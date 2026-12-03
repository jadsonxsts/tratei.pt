import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

const ALGORITHM = "aes-256-gcm";
const STORAGE_ROOT = path.join(process.cwd(), ".encrypted_storage");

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
 * Cifra um ficheiro em memória com AES-256-GCM e persiste o ciphertext.
 * Adaptador local para desenvolvimento/MVP; substituir por S3/Cloudflare R2 + KMS em produção.
 */
export async function encryptAndStoreFile(
  buffer: Buffer
): Promise<EncryptedBlobResult> {
  await fs.mkdir(STORAGE_ROOT, { recursive: true });

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag();
  const sha256Checksum = crypto.createHash("sha256").update(buffer).digest("hex");

  const storageKey = `${Date.now()}-${crypto.randomUUID()}.enc`;
  const targetPath = path.join(STORAGE_ROOT, storageKey);

  await fs.writeFile(targetPath, encrypted);

  return {
    storageKey,
    encryptionIv: iv.toString("hex"),
    encryptionAuthTag: authTag.toString("hex"),
    sha256Checksum,
    sizeBytes: buffer.length,
  };
}

export async function readAndDecryptFile(params: {
  storageKey: string;
  encryptionIv: string;
  encryptionAuthTag: string;
}): Promise<Buffer> {
  const key = getEncryptionKey();
  const safeKey = path.basename(params.storageKey);
  const targetPath = path.join(STORAGE_ROOT, safeKey);

  const encrypted = await fs.readFile(targetPath);
  const iv = Buffer.from(params.encryptionIv, "hex");
  const authTag = Buffer.from(params.encryptionAuthTag, "hex");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

export async function deleteEncryptedFile(storageKey: string): Promise<void> {
  const safeKey = path.basename(storageKey);
  const targetPath = path.join(STORAGE_ROOT, safeKey);
  try {
    await fs.unlink(targetPath);
  } catch {
    // Ficheiro já removido ou inexistente
  }
}
