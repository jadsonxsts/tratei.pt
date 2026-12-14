import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Exclui uma solicitação (só admin), com tudo o que lhe pertence: propostas,
 * pedido contratado, chat, tentativas de pagamento e ficheiros cifrados.
 *
 * Solicitações com dinheiro recebido não podem ser excluídas: o registo do
 * pagamento tem de ser mantido (contabilidade e eventual reembolso).
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Acesso reservado a administradores." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const request = await prisma.serviceRequest.findUnique({
    where: { id },
    select: {
      id: true,
      trackingCode: true,
      title: true,
      status: true,
      client: { select: { email: true } },
      order: {
        select: {
          id: true,
          paymentStatus: true,
          payments: { where: { status: "PAID" }, select: { id: true } },
        },
      },
    },
  });

  if (!request) {
    return NextResponse.json({ error: "Solicitação não encontrada." }, { status: 404 });
  }

  const order = request.order;
  if (order && (order.paymentStatus !== "PENDING" || order.payments.length > 0)) {
    return NextResponse.json(
      {
        error:
          "Esta solicitação já tem um pagamento recebido e não pode ser excluída. Trate primeiro do reembolso ou conclua o serviço.",
      },
      { status: 409 }
    );
  }

  await prisma.$transaction(async (tx) => {
    // Ficheiros cifrados do pedido e do chat (o conteúdo fica na tabela EncryptedBlob)
    const docs = await tx.encryptedDocument.findMany({
      where: {
        OR: [{ serviceRequestId: id }, ...(order ? [{ orderId: order.id }] : [])],
      },
      select: { id: true, storageKey: true },
    });
    if (docs.length > 0) {
      await tx.encryptedBlob.deleteMany({
        where: { storageKey: { in: docs.map((d) => d.storageKey) } },
      });
      await tx.encryptedDocument.deleteMany({
        where: { id: { in: docs.map((d) => d.id) } },
      });
    }

    // O pedido contratado leva consigo o chat, os pagamentos e a avaliação (cascade)
    if (order) await tx.order.delete({ where: { id: order.id } });
    await tx.moderationReport.deleteMany({ where: { serviceRequestId: id } });
    // As propostas são apagadas em cascata com a solicitação
    await tx.serviceRequest.delete({ where: { id } });

    await tx.auditLog.create({
      data: {
        userId: admin.id,
        action: "ADMIN_REQUEST_DELETED",
        entityType: "ServiceRequest",
        entityId: id,
        metadata: {
          trackingCode: request.trackingCode,
          title: request.title,
          status: request.status,
          clientEmail: request.client.email,
          filesDeleted: docs.length,
          hadOrder: Boolean(order),
        },
        ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      },
    });
  });

  return NextResponse.json({ ok: true });
}
