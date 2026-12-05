import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPayoutStage } from "@/lib/payments";

const schema = z.object({
  reference: z.string().trim().min(3, "Indique a referência da transferência.").max(120),
});

/** O admin regista que fez o repasse (transferência bancária) ao profissional. */
export async function POST(req: NextRequest, context: { params: Promise<{ orderId: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Acesso reservado a administradores." }, { status: 403 });
  }
  const { orderId } = await context.params;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });

  const stage = getPayoutStage(order);
  if (stage !== "AVAILABLE") {
    return NextResponse.json(
      {
        error:
          stage === "PAID_OUT"
            ? "Este repasse já foi registado."
            : "O repasse só fica disponível 15 dias depois da confirmação da entrega.",
      },
      { status: 409 }
    );
  }

  const payoutAt = new Date();
  await prisma.$transaction([
    prisma.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: "RELEASED",
        payoutAt,
        payoutReference: parsed.data.reference,
        payoutByUserId: admin.id,
      },
    }),
    prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: "PAYOUT_REGISTERED",
        entityType: "Order",
        entityId: orderId,
        metadata: { reference: parsed.data.reference, amountCents: order.professionalNetCents },
      },
    }),
  ]);

  return NextResponse.json({ ok: true, payoutAt });
}
