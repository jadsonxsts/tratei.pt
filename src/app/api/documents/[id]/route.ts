import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  deleteEncryptedFile,
  readAndDecryptFile,
} from "@/lib/crypto-storage";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id } = await context.params;
  const doc = await prisma.encryptedDocument.findUnique({
    where: { id },
  });

  if (!doc || doc.deletedAt) {
    return NextResponse.json(
      { error: "Documento não encontrado." },
      { status: 404 }
    );
  }

  // Controlo de acesso rigoroso: apenas o proprietário ou um Administrador
  if (doc.ownerUserId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Sem permissão para aceder a este documento." },
      { status: 403 }
    );
  }

  try {
    const decrypted = await readAndDecryptFile({
      storageKey: doc.storageKey,
      encryptionIv: doc.encryptionIv,
      encryptionAuthTag: doc.encryptionAuthTag,
    });

    return new NextResponse(new Uint8Array(decrypted), {
      status: 200,
      headers: {
        "Content-Type": doc.mimeType,
        "Content-Disposition": `inline; filename="${encodeURIComponent(doc.originalFileName)}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Erro ao decifrar documento:", error);
    return NextResponse.json(
      { error: "Não foi possível decifrar o documento." },
      { status: 500 }
    );
  }
}

/**
 * Eliminação de documento a pedido do titular (RGPD).
 */
export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id } = await context.params;
  const doc = await prisma.encryptedDocument.findUnique({ where: { id } });

  if (!doc || doc.deletedAt) {
    return NextResponse.json(
      { error: "Documento não encontrado." },
      { status: 404 }
    );
  }

  if (doc.ownerUserId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Sem permissão para eliminar este documento." },
      { status: 403 }
    );
  }

  await deleteEncryptedFile(doc.storageKey);
  await prisma.encryptedDocument.update({
    where: { id: doc.id },
    data: { deletedAt: new Date() },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "DOCUMENT_DELETED_RGPD",
      entityType: "EncryptedDocument",
      entityId: doc.id,
    },
  });

  return NextResponse.json({ deleted: true });
}
