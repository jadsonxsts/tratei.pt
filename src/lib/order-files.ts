import { DocumentKind } from "@prisma/client";
import { prisma } from "./prisma";
import { encryptAndStoreFile, MAX_UPLOAD_BYTES } from "./crypto-storage";

/** Formatos aceites no chat e nas entregas (inclui documentos de trabalho). */
export const ORDER_ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
]);

export const ORDER_MAX_FILE_BYTES = MAX_UPLOAD_BYTES; // 4 MB (limite do Vercel por envio)
export const ORDER_MAX_FILES_PER_MESSAGE = 5;

export function validateOrderFiles(files: File[]): string | null {
  if (files.length > ORDER_MAX_FILES_PER_MESSAGE) {
    return `Pode anexar no máximo ${ORDER_MAX_FILES_PER_MESSAGE} ficheiros de cada vez.`;
  }
  const total = files.reduce((t, f) => t + f.size, 0);
  if (total > ORDER_MAX_FILE_BYTES) {
    return "Os ficheiros juntos excedem 4 MB. Envie-os separadamente ou comprima-os (ZIP).";
  }
  for (const f of files) {
    if (!ORDER_ALLOWED_MIME_TYPES.has(f.type)) {
      return `Formato não permitido em "${f.name}". Use PDF, Word, Excel, PowerPoint, imagem, TXT ou ZIP.`;
    }
    if (f.size > ORDER_MAX_FILE_BYTES) {
      return `"${f.name}" excede o limite de 4 MB.`;
    }
  }
  return null;
}

/** Cifra e guarda os ficheiros ligados a um pedido e a uma mensagem. */
export async function storeOrderFiles(params: {
  files: File[];
  ownerUserId: string;
  orderId: string;
  messageId: string;
  serviceRequestId: string;
  kind: DocumentKind;
}) {
  for (const file of params.files) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const enc = await encryptAndStoreFile(buffer);
    await prisma.encryptedDocument.create({
      data: {
        ownerUserId: params.ownerUserId,
        orderId: params.orderId,
        messageId: params.messageId,
        kind: params.kind,
        originalFileName: file.name,
        mimeType: file.type,
        sizeBytes: enc.sizeBytes,
        storageKey: enc.storageKey,
        encryptionIv: enc.encryptionIv,
        encryptionAuthTag: enc.encryptionAuthTag,
        sha256Checksum: enc.sha256Checksum,
      },
    });
  }
}

export function getFormFiles(form: FormData): File[] {
  return form
    .getAll("files")
    .filter((f): f is File => f instanceof File && f.size > 0);
}
