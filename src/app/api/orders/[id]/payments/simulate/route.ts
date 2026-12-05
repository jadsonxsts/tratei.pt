import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrderAccess } from "@/lib/order-access";
import { isPaymentSimulationEnabled } from "@/lib/eupago";
import { markPaymentPaid } from "@/lib/payments";

/**
 * SÓ DESENVOLVIMENTO (EUPAGO_SIMULATION=true e NODE_ENV != production):
 * simula a notificação de pagamento da EuPago para o último pagamento pendente.
 */
export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isPaymentSimulationEnabled()) {
    return NextResponse.json({ error: "Simulação desativada." }, { status: 404 });
  }
  const { id } = await context.params;
  const access = await getOrderAccess(req, id);
  if (!access || access.role !== "CLIENT") {
    return NextResponse.json({ error: "Só o cliente pode simular o pagamento." }, { status: 403 });
  }

  const payment = await prisma.payment.findFirst({
    where: { orderId: id, status: "PENDING" },
    orderBy: { createdAt: "desc" },
  });
  if (!payment) {
    return NextResponse.json({ error: "Não há pagamento pendente." }, { status: 404 });
  }

  const result = await markPaymentPaid({ paymentId: payment.id, source: "SIMULATION" });
  return NextResponse.json(result);
}
