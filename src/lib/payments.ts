import { prisma } from "./prisma";

/** Dias de retenção após a confirmação da entrega, antes do repasse. */
export const PAYOUT_HOLD_DAYS = 15;

export function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

/**
 * Marca um pagamento como pago (idempotente). Usado pelo webhook EuPago e
 * pela simulação local. O valor fica retido na conta da plataforma
 * (HELD_IN_ESCROW) e o pedido passa a "Em curso".
 */
export async function markPaymentPaid(params: {
  paymentId: string;
  paidAt?: Date;
  providerTransactionId?: string | null;
  providerFeeCents?: number | null;
  source: "EUPAGO_WEBHOOK" | "SIMULATION";
}) {
  const paidAt = params.paidAt ?? new Date();

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: params.paymentId },
      include: { order: { select: { id: true, paymentStatus: true, serviceRequestId: true } } },
    });
    if (!payment) return { updated: false, reason: "NOT_FOUND" as const };
    if (payment.status === "PAID") return { updated: false, reason: "ALREADY_PAID" as const };

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "PAID",
        paidAt,
        providerTransactionId: params.providerTransactionId ?? payment.providerTransactionId,
        providerFeeCents: params.providerFeeCents ?? null,
      },
    });

    // Outras tentativas pendentes deixam de ser válidas
    await tx.payment.updateMany({
      where: { orderId: payment.orderId, id: { not: payment.id }, status: "PENDING" },
      data: { status: "CANCELLED" },
    });

    if (payment.order.paymentStatus === "PENDING") {
      await tx.order.update({
        where: { id: payment.orderId },
        data: { paymentStatus: "HELD_IN_ESCROW", paidAt, contactsUnlockedAt: paidAt },
      });
      await tx.serviceRequest.updateMany({
        where: { id: payment.order.serviceRequestId, status: "PROPOSAL_ACCEPTED" },
        data: { status: "IN_PROGRESS" },
      });
      const request = await tx.serviceRequest.findUnique({
        where: { id: payment.order.serviceRequestId },
        select: { clientUserId: true },
      });
      if (request) {
        await tx.message.create({
          data: {
            orderId: payment.orderId,
            senderUserId: request.clientUserId,
            kind: "SYSTEM",
            body: "Pagamento confirmado e retido em segurança pelo Tratei. O profissional já pode iniciar o trabalho.",
          },
        });
      }
    }

    if (payment.order.paymentStatus !== "PENDING") {
      // O pedido já tinha sido pago por outra via: este valor tem de ser devolvido
      await tx.auditLog.create({
        data: {
          action: "DUPLICATE_PAYMENT_NEEDS_REFUND",
          entityType: "Payment",
          entityId: payment.id,
          metadata: { orderId: payment.orderId, amountCents: payment.amountCents },
        },
      });
    }

    await tx.auditLog.create({
      data: {
        action: "PAYMENT_PAID",
        entityType: "Payment",
        entityId: payment.id,
        metadata: { orderId: payment.orderId, method: payment.method, source: params.source },
      },
    });

    return { updated: true as const, orderId: payment.orderId };
  });
}

export type PayoutStage = "AWAITING_PAYMENT" | "IN_PROGRESS" | "AWAITING_CONFIRMATION" | "HOLDING" | "AVAILABLE" | "PAID_OUT";

export function getPayoutStage(order: {
  paymentStatus: string;
  deliveredAt: Date | null;
  confirmedAt: Date | null;
  payoutDueAt: Date | null;
  payoutAt: Date | null;
}, now = new Date()): PayoutStage {
  if (order.payoutAt || order.paymentStatus === "RELEASED") return "PAID_OUT";
  if (order.paymentStatus === "PENDING") return "AWAITING_PAYMENT";
  if (!order.deliveredAt) return "IN_PROGRESS";
  if (!order.confirmedAt || !order.payoutDueAt) return "AWAITING_CONFIRMATION";
  return order.payoutDueAt <= now ? "AVAILABLE" : "HOLDING";
}
