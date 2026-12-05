import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrderAccess } from "@/lib/order-access";
import { detectBlockedContactInfo, moderateText } from "@/lib/compliance";
import { getFormFiles, storeOrderFiles, validateOrderFiles } from "@/lib/order-files";

const CLOSED_STATUSES = new Set(["COMPLETED", "CANCELLED"]);

/** Conversa do pedido + entrega, para cliente, profissional ou admin (leitura). */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const access = await getOrderAccess(req, id);
  if (!access) {
    return NextResponse.json({ error: "Sem acesso a esta conversa." }, { status: 403 });
  }
  const { order, role, actingUserId } = access;

  const messages = await prisma.message.findMany({
    where: { orderId: id },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      body: true,
      kind: true,
      createdAt: true,
      senderUserId: true,
      senderUser: { select: { fullName: true } },
      attachments: {
        where: { deletedAt: null },
        select: { id: true, originalFileName: true, sizeBytes: true, mimeType: true, kind: true },
      },
    },
  });

  return NextResponse.json({
    viewer: { role, userId: actingUserId },
    order: {
      id: order.id,
      status: order.serviceRequest.status,
      title: order.serviceRequest.title,
      amountCents: order.amountCents,
      paymentStatus: order.paymentStatus,
      deliveredAt: order.deliveredAt,
      payoutDueAt: order.payoutDueAt,
      deliveryNote: order.deliveryNote,
      confirmedAt: order.confirmedAt,
      clientName: order.serviceRequest.client.fullName,
      professionalName: order.proposal.professionalProfile.user.fullName,
    },
    messages,
  });
}

/** Envia mensagem (multipart: body + files[]). Admin não pode escrever. */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const access = await getOrderAccess(req, id);
  if (!access) {
    return NextResponse.json({ error: "Sem acesso a esta conversa." }, { status: 403 });
  }
  const { order, role, actingUserId } = access;
  if (role === "ADMIN") {
    return NextResponse.json(
      { error: "Modo administrador: a conversa é só de leitura." },
      { status: 403 }
    );
  }
  if (CLOSED_STATUSES.has(order.serviceRequest.status)) {
    return NextResponse.json({ error: "Este pedido já está encerrado." }, { status: 409 });
  }

  const form = await req.formData();
  const body = String(form.get("body") ?? "").trim().slice(0, 4000);
  const files = getFormFiles(form);

  if (!body && files.length === 0) {
    return NextResponse.json({ error: "Escreva uma mensagem ou anexe um ficheiro." }, { status: 400 });
  }
  const fileError = validateOrderFiles(files);
  if (fileError) return NextResponse.json({ error: fileError }, { status: 400 });

  if (body) {
    // Contactos externos só depois do pagamento protegido
    if (!order.contactsUnlockedAt) {
      const contact = detectBlockedContactInfo(body);
      if (contact.hasBlockedContact) {
        return NextResponse.json(
          {
            error: `Por segurança, não partilhe ${contact.reasons.join(", ")} antes do pagamento protegido. Mantenha a conversa na plataforma.`,
          },
          { status: 400 }
        );
      }
    }
    const moderation = moderateText(body);
    if (moderation.flagged) {
      return NextResponse.json(
        { error: `Mensagem bloqueada pela moderação (${moderation.matches.join(", ")}).` },
        { status: 400 }
      );
    }
  }

  const message = await prisma.message.create({
    data: { orderId: id, senderUserId: actingUserId, body, kind: "TEXT" },
  });

  if (files.length > 0) {
    await storeOrderFiles({
      files,
      ownerUserId: actingUserId,
      orderId: id,
      messageId: message.id,
      serviceRequestId: order.serviceRequest.id,
      kind: "CHAT_ATTACHMENT",
    });
  }

  return NextResponse.json({ messageId: message.id }, { status: 201 });
}
