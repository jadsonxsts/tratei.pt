import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrderAccess } from "@/lib/order-access";
import { readAndDecryptFile } from "@/lib/crypto-storage";

/** Descarrega um anexo ou ficheiro de entrega de um pedido (participantes e admin). */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string; docId: string }> }
) {
  const { id, docId } = await context.params;
  const access = await getOrderAccess(req, id);
  if (!access) {
    return NextResponse.json({ error: "Sem acesso a este ficheiro." }, { status: 403 });
  }

  const doc = await prisma.encryptedDocument.findFirst({
    where: { id: docId, orderId: id, deletedAt: null },
  });
  if (!doc) {
    return NextResponse.json({ error: "Ficheiro não encontrado." }, { status: 404 });
  }

  if (access.role === "ADMIN") {
    await prisma.auditLog.create({
      data: {
        userId: access.actingUserId,
        action: "ADMIN_DOWNLOAD_ORDER_FILE",
        entityType: "EncryptedDocument",
        entityId: doc.id,
        metadata: { orderId: id },
      },
    });
  }

  try {
    const data = await readAndDecryptFile(doc);
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": doc.mimeType,
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(doc.originalFileName)}`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Erro ao decifrar anexo do pedido:", error);
    return NextResponse.json({ error: "Não foi possível abrir o ficheiro." }, { status: 500 });
  }
}
