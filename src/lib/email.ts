import { Resend } from "resend";

/**
 * Envio de emails transacionais via Resend.
 * - RESEND_API_KEY: chave da API (só em variáveis de ambiente).
 * - EMAIL_FROM: remetente num domínio verificado no Resend (ex.: tratei.pt).
 * Sem chave, os emails não são enviados e ficam apenas registados no log,
 * para o desenvolvimento local não falhar.
 */

const DEFAULT_FROM = "Tratei.pt <contato@tratei.pt>";
const BATCH_LIMIT = 100; // máximo de emails por chamada batch do Resend

let client: Resend | null = null;

function getClient(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  if (!client) client = new Resend(key);
  return client;
}

export function getAppUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "https://tratei.pt").replace(/\/$/, "");
}

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Evita envios duplicados se a mesma ação for repetida (ex.: retry). */
  idempotencyKey?: string;
}

function fromAddress() {
  return process.env.EMAIL_FROM || DEFAULT_FROM;
}

function replyTo() {
  return process.env.EMAIL_REPLY_TO || undefined;
}

/** Envia um email. Nunca lança erro: uma falha de email não pode partir o fluxo. */
export async function sendEmail(message: EmailMessage): Promise<boolean> {
  const resend = getClient();
  if (!resend) {
    console.info(`[email] RESEND_API_KEY em falta; não enviado: "${message.subject}" → ${message.to}`);
    return false;
  }
  try {
    const { error } = await resend.emails.send(
      {
        from: fromAddress(),
        to: message.to,
        replyTo: replyTo(),
        subject: message.subject,
        html: message.html,
        text: message.text,
      },
      message.idempotencyKey ? { idempotencyKey: message.idempotencyKey } : undefined
    );
    if (error) {
      console.error(`[email] Falha ao enviar "${message.subject}":`, error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`[email] Erro ao enviar "${message.subject}":`, err);
    return false;
  }
}

/**
 * Envia vários emails individuais (um destinatário por email, ninguém vê os
 * outros endereços), agrupados em lotes de 100.
 */
export async function sendEmailBatch(messages: EmailMessage[]): Promise<number> {
  if (messages.length === 0) return 0;
  const resend = getClient();
  if (!resend) {
    console.info(`[email] RESEND_API_KEY em falta; ${messages.length} email(s) não enviados.`);
    return 0;
  }
  let sent = 0;
  for (let i = 0; i < messages.length; i += BATCH_LIMIT) {
    const chunk = messages.slice(i, i + BATCH_LIMIT);
    try {
      const { data, error } = await resend.batch.send(
        chunk.map((m) => ({
          from: fromAddress(),
          to: m.to,
          replyTo: replyTo(),
          subject: m.subject,
          html: m.html,
          text: m.text,
        })),
        { batchValidation: "permissive" }
      );
      if (error) {
        console.error("[email] Falha no envio em lote:", error.message);
        continue;
      }
      sent += data?.data.length ?? 0;
    } catch (err) {
      console.error("[email] Erro no envio em lote:", err);
    }
  }
  return sent;
}
