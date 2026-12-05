import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getOrderAccess } from "@/lib/order-access";
import {
  EUPAGO_LIMITS,
  EupagoError,
  createCardPayment,
  createMbwayPayment,
  createMultibancoReference,
  createPixPayment,
  getEupagoApiKey,
  isPaymentSimulationEnabled,
} from "@/lib/eupago";
import { addDays } from "@/lib/payments";

const createSchema = z.discriminatedUnion("method", [
  z.object({
    method: z.literal("MBWAY"),
    phone: z
      .string()
      .transform((v) => v.replace(/\D/g, "").replace(/^351/, ""))
      .refine((v) => /^9\d{8}$/.test(v), "Indique um número de telemóvel português com 9 dígitos (9xx xxx xxx)."),
  }),
  z.object({ method: z.literal("MULTIBANCO") }),
  z.object({
    method: z.literal("PIX"),
    cpf: z
      .string()
      .transform((v) => v.replace(/\D/g, ""))
      .refine(isValidCpf, "CPF inválido. Confirme os 11 dígitos."),
    phone: z
      .string()
      .transform((v) => v.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, ""))
      .refine((v) => /^\d{10,11}$/.test(v), "Indique o telemóvel brasileiro com DDD (ex.: 11 99999 9999)."),
  }),
  z.object({ method: z.literal("CREDIT_CARD") }),
]);

const MULTIBANCO_VALID_DAYS = 3;

/** Validação dos dígitos verificadores do CPF (não guardamos o CPF). */
function isValidCpf(cpf: string) {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const digit = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(cpf[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10]);
}

function publicPayment(p: {
  id: string;
  method: string;
  status: string;
  amountCents: number;
  mbEntity: string | null;
  mbReference: string | null;
  expiresAt: Date | null;
  redirectUrl: string | null;
  phoneLast4: string | null;
  paidAt: Date | null;
  failureReason: string | null;
  createdAt: Date;
}) {
  return {
    id: p.id,
    method: p.method,
    status: p.status,
    amountCents: p.amountCents,
    mbEntity: p.mbEntity,
    mbReference: p.mbReference,
    expiresAt: p.expiresAt,
    redirectUrl: p.status === "PENDING" ? p.redirectUrl : null,
    phoneLast4: p.phoneLast4,
    paidAt: p.paidAt,
    failureReason: p.failureReason,
    createdAt: p.createdAt,
  };
}

/** Estado do pagamento do pedido (cliente, profissional ou admin). */
export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const access = await getOrderAccess(req, id);
  if (!access) return NextResponse.json({ error: "Sem acesso a este pedido." }, { status: 403 });

  const payments = await prisma.payment.findMany({
    where: { orderId: id },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  // Pagamentos MB WAY expiram ao fim de 5 minutos sem aprovação na app
  const now = Date.now();
  for (const p of payments) {
    if (p.status === "PENDING" && p.expiresAt && p.expiresAt.getTime() < now) {
      await prisma.payment.update({ where: { id: p.id }, data: { status: "EXPIRED" } });
      p.status = "EXPIRED";
    }
  }

  return NextResponse.json({
    viewer: { role: access.role },
    order: {
      id: access.order.id,
      amountCents: access.order.amountCents,
      paymentStatus: access.order.paymentStatus,
      paidAt: access.order.paidAt,
    },
    payments: payments.map(publicPayment),
    configured: Boolean(getEupagoApiKey()),
    simulation: isPaymentSimulationEnabled(),
  });
}

/** O cliente inicia um pagamento com MB WAY, Multibanco ou cartão. */
export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const access = await getOrderAccess(req, id);
  if (!access || access.role !== "CLIENT") {
    return NextResponse.json(
      { error: access?.role === "ADMIN" ? "Modo administrador: só o cliente pode pagar." : "Só o cliente pode pagar este pedido." },
      { status: 403 }
    );
  }
  const { order } = access;
  if (order.paymentStatus !== "PENDING") {
    return NextResponse.json({ error: "Este pedido já está pago." }, { status: 409 });
  }

  const parsed = createSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Método de pagamento inválido." },
      { status: 400 }
    );
  }
  const input = parsed.data;

  // Valor calculado sempre no servidor a partir do pedido
  const amountCents = order.amountCents;
  const limits = EUPAGO_LIMITS[input.method];
  if (amountCents < limits.min || amountCents > limits.max) {
    return NextResponse.json(
      { error: `Este método não aceita o valor ${(amountCents / 100).toFixed(2)} €. Escolha outro método.` },
      { status: 400 }
    );
  }

  const apiKey = getEupagoApiKey();
  const simulation = isPaymentSimulationEnabled();
  if (!apiKey && !simulation) {
    return NextResponse.json(
      { error: "Os pagamentos ainda não estão configurados. Tente mais tarde." },
      { status: 503 }
    );
  }

  // Evita várias referências ativas para o mesmo método
  await prisma.payment.updateMany({
    where: { orderId: id, method: input.method, status: "PENDING" },
    data: { status: "CANCELLED" },
  });

  const identifier = `TRT-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
  const client = await prisma.user.findUnique({
    where: { id: order.serviceRequest.clientUserId },
    select: { email: true, fullName: true },
  });
  const request = await prisma.serviceRequest.findUnique({
    where: { id: order.serviceRequest.id },
    select: { trackingCode: true },
  });

  try {
    let data: {
      providerTransactionId?: string | null;
      providerReference?: string | null;
      mbEntity?: string;
      mbReference?: string;
      expiresAt?: Date;
      redirectUrl?: string;
      phoneLast4?: string;
    } = {};

    if (input.method === "MBWAY") {
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
      if (apiKey) {
        const r = await createMbwayPayment({
          apiKey,
          identifier,
          amountCents,
          phone: input.phone,
          customerName: client?.fullName,
          customerEmail: client?.email,
        });
        data = { providerTransactionId: r.transactionId, providerReference: r.reference };
      }
      data = { ...data, expiresAt, phoneLast4: input.phone.slice(-4) };
    } else if (input.method === "PIX") {
      if (apiKey) {
        const r = await createPixPayment({
          apiKey,
          identifier,
          amountCents,
          customerName: client?.fullName ?? "Cliente Tratei",
          customerEmail: client?.email,
          cpf: input.cpf,
          phone: input.phone,
        });
        data = { providerTransactionId: r.transactionId, providerReference: r.reference };
      }
      // A EuPago não documenta o prazo do PIX: fica pendente até ao webhook
      data = { ...data, phoneLast4: input.phone.slice(-4) };
    } else if (input.method === "MULTIBANCO") {
      const expiresOn = addDays(new Date(), MULTIBANCO_VALID_DAYS);
      if (apiKey) {
        const r = await createMultibancoReference({ apiKey, identifier, amountCents, expiresOn });
        data = {
          mbEntity: r.entity,
          mbReference: r.reference,
          providerReference: r.reference,
          expiresAt: new Date(`${r.expiresOn}T23:59:59Z`),
        };
      } else {
        data = { mbEntity: "00000", mbReference: "000 000 000", expiresAt: expiresOn };
      }
    } else {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || req.nextUrl.origin;
      const back = `${appUrl}/acompanhar?codigo=${encodeURIComponent(request?.trackingCode ?? "")}`;
      if (apiKey) {
        const r = await createCardPayment({
          apiKey,
          identifier,
          amountCents,
          customerEmail: client?.email ?? "",
          successUrl: `${back}&pagamento=sucesso`,
          failUrl: `${back}&pagamento=falhou`,
          backUrl: back,
        });
        data = { providerTransactionId: r.transactionId, providerReference: r.reference, redirectUrl: r.redirectUrl };
      }
      data = { ...data, expiresAt: new Date(Date.now() + 60 * 60 * 1000) };
    }

    const payment = await prisma.payment.create({
      data: { orderId: id, method: input.method, amountCents, identifier, ...data },
    });

    return NextResponse.json({ payment: publicPayment(payment), simulation: !apiKey }, { status: 201 });
  } catch (e) {
    if (e instanceof EupagoError) {
      console.error("EuPago:", e.code, e.message);
      return NextResponse.json({ error: e.message }, { status: 502 });
    }
    console.error("Erro ao criar pagamento:", e);
    return NextResponse.json({ error: "Erro interno ao iniciar o pagamento." }, { status: 500 });
  }
}
