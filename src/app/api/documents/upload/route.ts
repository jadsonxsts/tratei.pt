import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encryptAndStoreFile, MAX_UPLOAD_BYTES } from "@/lib/crypto-storage";
import { DocumentKind } from "@prisma/client";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_SIZE_BYTES = MAX_UPLOAD_BYTES; // 4 MB (limite do Vercel por envio)

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const kindRaw = formData.get("kind");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Ficheiro em falta no pedido." },
        { status: 400 }
      );
    }

    if (
      typeof kindRaw !== "string" ||
      !Object.values(DocumentKind).includes(kindRaw as DocumentKind)
    ) {
      return NextResponse.json(
        { error: "Tipo de documento inválido." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Formato não permitido. Utilize PDF, JPG, PNG ou WEBP." },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "O ficheiro excede o limite máximo de 4 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const encrypted = await encryptAndStoreFile(buffer);

    const profile = await prisma.professionalProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });

    const doc = await prisma.encryptedDocument.create({
      data: {
        ownerUserId: user.id,
        professionalProfileId: profile?.id ?? null,
        kind: kindRaw as DocumentKind,
        originalFileName: file.name,
        mimeType: file.type,
        sizeBytes: encrypted.sizeBytes,
        storageKey: encrypted.storageKey,
        encryptionIv: encrypted.encryptionIv,
        encryptionAuthTag: encrypted.encryptionAuthTag,
        sha256Checksum: encrypted.sha256Checksum,
      },
      select: {
        id: true,
        kind: true,
        originalFileName: true,
        mimeType: true,
        sizeBytes: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ document: doc }, { status: 201 });
  } catch (error) {
    console.error("Erro no upload cifrado:", error);
    return NextResponse.json(
      { error: "Erro ao cifrar e guardar o documento." },
      { status: 500 }
    );
  }
}
