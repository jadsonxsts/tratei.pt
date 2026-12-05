import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { prisma } from "./prisma";

const ALGORITHM = "aes-256-gcm";
// Pasta antiga (só desenvolvimento): lida como recurso para ficheiros anteriores
const LEGACY_STORAGE_ROOT = path.join(process.cwd(), ".encrypted_storage");

/**
 * Limite por envio. O Vercel rejeita pedidos acima de ~4,5 MB, por isso o
 * total de ficheiros num envio não pode passar de 4 MB.
 */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

function getEncryptionKey(): Buffer {
  const keyHex = process.env.FILE_ENCRYPTION_KEY;
  if (!keyHex || keyHex.length !== 64) {
    throw new Error(
      "FILE_ENCRYPTION_KEY deve ser uma chave hexadecimal de 64 caracteres (32 bytes AES-256)."
    );
  }
  return Buffer.from(keyHex, "hex");
}

export interface EncryptedBlobResult {
  storageKey: string;
  encryptionIv: string;
  encryptionAuthTag: string;
  sha256Checksum: string;
  sizeBytes: number;
}

/**
 * Cifra um ficheiro com AES-256-GCM e guarda o ciphertext na base (Neon),
 * na tabela EncryptedBlob. A chave nunca sai das variáveis de ambiente.
 */
export async function encryptAndStoreFile(
  buffer: Buffer
): Promise<EncryptedBlobResult> {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag();
  const sha256Checksum = crypto.createHash("sha256").update(buffer).digest("hex");

  const storageKey = `${Date.now()}-${crypto.randomUUID()}.enc`;
  await prisma.encryptedBlob.create({
    data: { storageKey, data: new Uint8Array(encrypted) },
  });

  return {
    storageKey,
    encryptionIv: iv.toString("hex"),
    encryptionAuthTag: authTag.toString("hex"),
    sha256Checksum,
    sizeBytes: buffer.length,
  };
}

async function readCiphertext(storageKey: string): Promise<Buffer> {
  const blob = await prisma.encryptedBlob.findUnique({ where: { storageKey } });
  if (blob) return Buffer.from(blob.data);
  // Ficheiros criados antes da migração para a base (apenas local)
  return fs.readFile(path.join(LEGACY_STORAGE_ROOT, path.basename(storageKey)));
}

export async function readAndDecryptFile(params: {
  storageKey: string;
  encryptionIv: string;
  encryptionAuthTag: string;
}): Promise<Buffer> {
  const key = getEncryptionKey();
  const encrypted = await readCiphertext(params.storageKey);
  const iv = Buffer.from(params.encryptionIv, "hex");
  const authTag = Buffer.from(params.encryptionAuthTag, "hex");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

export async function deleteEncryptedFile(storageKey: string): Promise<void> {
  await prisma.encryptedBlob.deleteMany({ where: { storageKey } });
  try {
    await fs.unlink(path.join(LEGACY_STORAGE_ROOT, path.basename(storageKey)));
  } catch {
    // Não existe localmente (caso normal em produção)
  }
}
