import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getEupagoApiKey } from "@/lib/eupago";
import { safeTokenEquals } from "@/lib/order-access";
import { markPaymentPaid } from "@/lib/payments";

/**
 * Webhook EuPago 1.0 (configurar no backoffice: Canais → Listagem de canais →
 * "Receber notificação para um URL" → https://<domínio>/api/webhooks/eupago).
 *
 * A EuPago envia, por GET, quando uma referência é paga:
 * valor, canal, referencia, transacao, identificador, mp, chave_api, data,
 * entidade, comissao, local.
 *
 * Verificações: chave_api tem de ser igual à nossa chave (comparação em tempo
 * constante), o identificador tem de existir e o valor tem de bater certo.
 * Falha fechada se a chave não estiver configurada. Idempotente.
 */
async function handle(params: URLSearchParams) {
  const apiKey = getEupagoApiKey();
  if (!apiKey) {
    console.error("Webhook EuPago recebido sem EUPAGO_API_KEY configurada.");
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }

  const chave = params.get("chave_api") ?? "";
  if (!chave || !safeTokenEquals(chave, apiKey)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const identifier = params.get("identificador") ?? "";
  const valor = Number(String(params.get("valor") ?? "").replace(",", "."));
  const payment = identifier
    ? await prisma.payment.findUnique({ where: { identifier } })
    : null;

  if (!payment) {
    // 200 para a EuPago não repetir indefinidamente; fica registado para análise
    await prisma.auditLog.create({
      data: {
        action: "EUPAGO_WEBHOOK_UNKNOWN_IDENTIFIER",
        entityType: "Payment",
        entityId: identifier || "unknown",
        metadata: { referencia: params.get("referencia"), mp: params.get("mp"), valor: params.get("valor") },
      },
    });
    return NextResponse.json({ ok: true });
  }

  if (!Number.isFinite(valor) || Math.round(valor * 100) !== payment.amountCents) {
    await prisma.auditLog.create({
      data: {
        action: "EUPAGO_WEBHOOK_AMOUNT_MISMATCH",
        entityType: "Payment",
        entityId: payment.id,
        metadata: { expectedCents: payment.amountCents, received: params.get("valor") },
      },
    });
    return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
  }

  const comissao = Number(String(params.get("comissao") ?? "").replace(",", "."));
  await markPaymentPaid({
    paymentId: payment.id,
    providerTransactionId: params.get("transacao"),
    providerFeeCents: Number.isFinite(comissao) ? Math.round(comissao * 100) : null,
    source: "EUPAGO_WEBHOOK",
  });

  return NextResponse.json({ ok: true });
}

export async function GET(req: NextRequest) {
  return handle(req.nextUrl.searchParams);
}

/** Alguns canais enviam por POST (form ou JSON); aceita os mesmos campos. */
export async function POST(req: NextRequest) {
  const params = new URLSearchParams(req.nextUrl.searchParams);
  const type = req.headers.get("content-type") ?? "";
  try {
    if (type.includes("application/json")) {
      const body = (await req.json()) as Record<string, unknown>;
      for (const [k, v] of Object.entries(body)) if (v != null) params.set(k, String(v));
    } else if (type.includes("form")) {
      const form = await req.formData();
      for (const [k, v] of form.entries()) params.set(k, String(v));
    }
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  return handle(params);
}
