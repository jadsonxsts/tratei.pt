import { NextRequest, NextResponse, after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isRequestClient } from "@/lib/order-access";
import { notifyProposalAccepted, runNotification } from "@/lib/notifications";

const schema = z.object({ proposalId: z.string().min(1) });

/**
 * Cliente aceita uma proposta: cria o pedido contratado (Order), marca a
 * proposta como aceite, recusa as restantes e abre o chat com o profissional.
 * O pedido fica PROPOSAL_ACCEPTED até o cliente pagar via EuPago.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Proposta inválida." }, { status: 400 });
  }

  const request = await prisma.serviceRequest.findUnique({
    where: { id },
    include: { serviceItem: { select: { commissionRate: true } }, order: true },
  });
  if (!request) {
    return NextResponse.json({ error: "Solicitação não encontrada." }, { status: 404 });
  }

  const client = await isRequestClient(req, request);
  if (!client.ok) {
    return NextResponse.json(
      {
        error:
          client.sessionRole === "ADMIN"
            ? "Modo administrador: só o cliente pode aceitar propostas."
            : "Sem permissão para aceitar propostas nesta solicitação.",
      },
      { status: 403 }
    );
  }

  if (request.order || request.status !== "OPEN") {
    return NextResponse.json(
      { error: "Esta solicitação já tem uma proposta aceite." },
      { status: 409 }
    );
  }

  const proposal = await prisma.proposal.findFirst({
    where: { id: parsed.data.proposalId, serviceRequestId: id, status: "PENDING" },
  });
  if (!proposal) {
    return NextResponse.json({ error: "Proposta não encontrada." }, { status: 404 });
  }

  const amountCents = proposal.totalWithVatCents;
  const vatCents = proposal.totalWithVatCents - proposal.priceCents;
  const platformFeeCents = Math.round(
    proposal.priceCents * Number(request.serviceItem.commissionRate)
  );

  const order = await prisma.$transaction(async (tx) => {
    await tx.proposal.update({ where: { id: proposal.id }, data: { status: "ACCEPTED" } });
    await tx.proposal.updateMany({
      where: { serviceRequestId: id, id: { not: proposal.id }, status: "PENDING" },
      data: { status: "REJECTED" },
    });
    // Aguarda pagamento (EuPago); passa a IN_PROGRESS quando o pagamento é confirmado
    await tx.serviceRequest.update({ where: { id }, data: { status: "PROPOSAL_ACCEPTED" } });
    const created = await tx.order.create({
      data: {
        serviceRequestId: id,
        proposalId: proposal.id,
        amountCents,
        vatCents,
        platformFeeCents,
        // O IVA é faturado pelo profissional, por isso fica com ele; a plataforma retém só a comissão
        professionalNetCents: amountCents - platformFeeCents,
      },
    });
    await tx.message.create({
      data: {
        orderId: created.id,
        senderUserId: request.clientUserId,
        kind: "SYSTEM",
        body: "Proposta aceite. Conclua o pagamento para o profissional iniciar o trabalho. O chat já está aberto para combinarem os detalhes.",
      },
    });
    await tx.auditLog.create({
      data: {
        userId: request.clientUserId,
        action: "PROPOSAL_ACCEPTED",
        entityType: "Order",
        entityId: created.id,
        metadata: { proposalId: proposal.id, serviceRequestId: id },
      },
    });
    return created;
  });

  after(() => runNotification("proposal-accepted", () => notifyProposalAccepted(order.id)));

  return NextResponse.json({ orderId: order.id }, { status: 201 });
}
