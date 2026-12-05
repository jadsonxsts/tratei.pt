import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrderAccess } from "@/lib/order-access";
import { moderateText } from "@/lib/compliance";
import { getFormFiles, storeOrderFiles, validateOrderFiles } from "@/lib/order-files";

/**
 * O profissional entrega o trabalho: um ou mais ficheiros (DELIVERY_FILE) e
 * uma nota opcional. O pedido passa a DELIVERED e aguarda confirmação do
 * cliente. Pode reenviar uma nova versão enquanto o cliente não confirmar.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const access = await getOrderAccess(req, id);
  if (!access || access.role !== "PROFESSIONAL") {
    return NextResponse.json(
      { error: "Só o profissional contratado pode enviar a entrega." },
      { status: 403 }
    );
  }
  const { order, actingUserId } = access;

  if (order.paymentStatus !== "HELD_IN_ESCROW") {
    return NextResponse.json(
      { error: "Só pode entregar depois de o cliente concluir o pagamento." },
      { status: 409 }
    );
  }
  if (order.confirmedAt || !["IN_PROGRESS", "DELIVERED"].includes(order.serviceRequest.status)) {
    return NextResponse.json(
      { error: "Este pedido já não aceita entregas." },
      { status: 409 }
    );
  }

  const form = await req.formData();
  const note = String(form.get("note") ?? "").trim().slice(0, 2000);
  const files = getFormFiles(form);
  if (files.length === 0) {
    return NextResponse.json(
      { error: "Anexe pelo menos um ficheiro com a entrega." },
      { status: 400 }
    );
  }
  const fileError = validateOrderFiles(files);
  if (fileError) return NextResponse.json({ error: fileError }, { status: 400 });
  if (note && moderateText(note).flagged) {
    return NextResponse.json({ error: "A nota contém expressões não permitidas." }, { status: 400 });
  }

  const isResend = Boolean(order.deliveredAt);
  const message = await prisma.message.create({
    data: {
      orderId: id,
      senderUserId: actingUserId,
      kind: "DELIVERY",
      body: note || (isResend ? "Nova versão da entrega." : "Entrega final do serviço."),
    },
  });

  await storeOrderFiles({
    files,
    ownerUserId: actingUserId,
    orderId: id,
    messageId: message.id,
    serviceRequestId: order.serviceRequest.id,
    kind: "DELIVERY_FILE",
  });

  await prisma.$transaction([
    prisma.order.update({
      where: { id },
      data: { deliveredAt: new Date(), deliveryNote: note || null },
    }),
    prisma.serviceRequest.update({
      where: { id: order.serviceRequest.id },
      data: { status: "DELIVERED" },
    }),
    prisma.auditLog.create({
      data: {
        userId: actingUserId,
        action: isResend ? "ORDER_DELIVERY_RESENT" : "ORDER_DELIVERED",
        entityType: "Order",
        entityId: id,
        metadata: { files: files.map((f) => f.name) },
      },
    }),
  ]);

  return NextResponse.json({ delivered: true }, { status: 201 });
}
