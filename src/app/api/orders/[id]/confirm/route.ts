import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrderAccess } from "@/lib/order-access";
import { addDays, PAYOUT_HOLD_DAYS } from "@/lib/payments";

/** O cliente confirma que recebeu a entrega: o pedido fica concluído. */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const access = await getOrderAccess(req, id);
  if (!access || access.role !== "CLIENT") {
    return NextResponse.json(
      { error: "Só o cliente pode confirmar a receção da entrega." },
      { status: 403 }
    );
  }
  const { order, actingUserId } = access;

  if (!order.deliveredAt || order.serviceRequest.status !== "DELIVERED") {
    return NextResponse.json(
      { error: "Ainda não há entrega para confirmar." },
      { status: 409 }
    );
  }

  const confirmedAt = new Date();
  await prisma.$transaction([
    prisma.order.update({
      where: { id },
      // Início da retenção: o repasse ao profissional fica disponível após 15 dias
      data: { confirmedAt, payoutDueAt: addDays(confirmedAt, PAYOUT_HOLD_DAYS) },
    }),
    prisma.serviceRequest.update({
      where: { id: order.serviceRequest.id },
      data: { status: "COMPLETED" },
    }),
    prisma.message.create({
      data: {
        orderId: id,
        senderUserId: actingUserId,
        kind: "SYSTEM",
        body: "O cliente confirmou a receção da entrega. Pedido concluído.",
      },
    }),
    prisma.auditLog.create({
      data: {
        userId: actingUserId,
        action: "ORDER_DELIVERY_CONFIRMED",
        entityType: "Order",
        entityId: id,
      },
    }),
  ]);

  return NextResponse.json({ confirmed: true });
}
