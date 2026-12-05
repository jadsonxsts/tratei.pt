import { prisma } from "./prisma";
import { getPayoutStage, PAYOUT_HOLD_DAYS, type PayoutStage } from "./payments";

export interface EarningRow {
  orderId: string;
  serviceRequestId: string;
  trackingCode: string | null;
  title: string;
  clientName: string;
  professionalName: string;
  professionalEmail: string;
  amountCents: number;
  platformFeeCents: number;
  professionalNetCents: number;
  paymentStatus: string;
  paidAt: Date | null;
  deliveredAt: Date | null;
  confirmedAt: Date | null;
  payoutDueAt: Date | null;
  payoutAt: Date | null;
  payoutReference: string | null;
  stage: PayoutStage;
}

/** Pedidos contratados com dados de repasse (por profissional, ou todos para o admin). */
export async function listEarnings(where: { professionalProfileId?: string } = {}) {
  const orders = await prisma.order.findMany({
    where: where.professionalProfileId
      ? { proposal: { professionalProfileId: where.professionalProfileId } }
      : undefined,
    orderBy: { createdAt: "desc" },
    take: 300,
    include: {
      serviceRequest: {
        select: { id: true, trackingCode: true, title: true, client: { select: { fullName: true } } },
      },
      proposal: {
        select: {
          professionalProfile: { select: { user: { select: { fullName: true, email: true } } } },
        },
      },
    },
  });

  const now = new Date();
  const rows: EarningRow[] = orders.map((o) => ({
    orderId: o.id,
    serviceRequestId: o.serviceRequest.id,
    trackingCode: o.serviceRequest.trackingCode,
    title: o.serviceRequest.title,
    clientName: o.serviceRequest.client.fullName,
    professionalName: o.proposal.professionalProfile.user.fullName,
    professionalEmail: o.proposal.professionalProfile.user.email,
    amountCents: o.amountCents,
    platformFeeCents: o.platformFeeCents,
    professionalNetCents: o.professionalNetCents,
    paymentStatus: o.paymentStatus,
    paidAt: o.paidAt,
    deliveredAt: o.deliveredAt,
    confirmedAt: o.confirmedAt,
    payoutDueAt: o.payoutDueAt,
    payoutAt: o.payoutAt,
    payoutReference: o.payoutReference,
    stage: getPayoutStage(o, now),
  }));

  const sum = (stages: PayoutStage[]) =>
    rows.filter((r) => stages.includes(r.stage)).reduce((t, r) => t + r.professionalNetCents, 0);

  return {
    holdDays: PAYOUT_HOLD_DAYS,
    totals: {
      inProgressCents: sum(["IN_PROGRESS", "AWAITING_CONFIRMATION"]),
      holdingCents: sum(["HOLDING"]),
      availableCents: sum(["AVAILABLE"]),
      paidOutCents: sum(["PAID_OUT"]),
    },
    rows,
  };
}
