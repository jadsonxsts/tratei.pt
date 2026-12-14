import { ProfessionalStatus, UserRole } from "@prisma/client";
import { prisma } from "./prisma";
import { sendEmail, sendEmailBatch } from "./email";
import { getAreaForItem } from "./service-areas";
import {
  newRequestForAdminEmail,
  newRequestForProfessionalEmail,
  proposalAcceptedEmail,
  proposalReceivedEmail,
  requestConfirmationEmail,
} from "./email-templates";

/**
 * Notificações por email. Correm depois da resposta (via `after()`), por isso
 * nunca atrasam nem fazem falhar o pedido do utilizador.
 */

/**
 * Novo pedido: confirmação ao cliente, aviso aos profissionais aprovados na
 * área e aviso a todos os administradores (sempre, mesmo se sinalizado).
 */
export async function notifyRequestCreated(serviceRequestId: string) {
  const request = await prisma.serviceRequest.findUnique({
    where: { id: serviceRequestId },
    include: {
      serviceItem: { select: { namePt: true, slug: true } },
      client: { select: { id: true, email: true, fullName: true } },
    },
  });
  if (!request) return;

  await sendEmail(
    requestConfirmationEmail({
      to: request.client.email,
      clientName: request.client.fullName,
      requestId: request.id,
      trackingCode: request.trackingCode,
      trackingToken: request.trackingToken,
      serviceName: request.serviceItem.namePt,
      title: request.title,
      description: request.description,
      urgency: request.urgency,
      desiredDeadlineAt: request.desiredDeadlineAt,
      budgetCents: request.budgetCents,
    })
  );

  // Pedidos sinalizados pela moderação não são divulgados antes de revistos
  const professionals = request.moderationFlagged
    ? []
    : await prisma.professionalProfile.findMany({
    where: {
      status: ProfessionalStatus.APPROVED,
      userId: { not: request.client.id },
      categoryApprovals: {
        some: { categoryGroup: request.categoryGroup, status: ProfessionalStatus.APPROVED },
      },
    },
    select: { user: { select: { email: true, fullName: true } } },
  });

  const sent = professionals.length === 0 ? 0 : await sendEmailBatch(
    professionals.map((p) =>
      newRequestForProfessionalEmail({
        to: p.user.email,
        professionalName: p.user.fullName,
        requestId: request.id,
        trackingCode: request.trackingCode,
        serviceName: request.serviceItem.namePt,
        title: request.title,
        description: request.description,
        urgency: request.urgency,
        desiredDeadlineAt: request.desiredDeadlineAt,
        budgetCents: request.budgetCents,
      })
    )
  );
  console.info(`[email] Pedido ${request.trackingCode ?? request.id}: ${sent}/${professionals.length} profissionais avisados.`);

  // Administradores: recebem sempre, com os contactos do cliente
  const admins = await prisma.user.findMany({
    where: { role: UserRole.ADMIN, isActive: true },
    select: { email: true, fullName: true },
  });
  const area = getAreaForItem({
    slug: request.serviceItem.slug,
    categoryGroup: request.categoryGroup,
  });
  await sendEmailBatch(
    admins.map((a) =>
      newRequestForAdminEmail({
        to: a.email,
        adminName: a.fullName,
        requestId: request.id,
        trackingCode: request.trackingCode,
        areaName: area.name,
        serviceName: request.serviceItem.namePt,
        title: request.title,
        description: request.description,
        clientName: request.client.fullName,
        clientEmail: request.client.email,
        clientWhatsapp: request.contactWhatsapp,
        urgency: request.urgency,
        desiredDeadlineAt: request.desiredDeadlineAt,
        budgetCents: request.budgetCents,
        moderationFlagged: request.moderationFlagged,
        moderationNotes: request.moderationNotes,
        professionalsNotified: sent,
      })
    )
  );
}

/** Nova proposta: avisa o cliente. */
export async function notifyProposalCreated(proposalId: string) {
  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId },
    include: {
      serviceRequest: {
        include: { client: { select: { email: true, fullName: true } } },
      },
      professionalProfile: { select: { user: { select: { fullName: true } } } },
    },
  });
  if (!proposal) return;
  const req = proposal.serviceRequest;

  await sendEmail(
    proposalReceivedEmail({
      to: req.client.email,
      clientName: req.client.fullName,
      proposalId: proposal.id,
      requestId: req.id,
      trackingCode: req.trackingCode,
      trackingToken: req.trackingToken,
      requestTitle: req.title,
      professionalName: proposal.professionalProfile.user.fullName,
      totalWithVatCents: proposal.totalWithVatCents,
      vatRate: Number(proposal.vatRate),
      deliveryDays: proposal.deliveryDays,
      scopeDescription: proposal.scopeDescription,
    })
  );
}

/** Proposta aceite: avisa o profissional. */
export async function notifyProposalAccepted(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      proposal: {
        include: {
          professionalProfile: { select: { user: { select: { email: true, fullName: true } } } },
        },
      },
      serviceRequest: { include: { client: { select: { fullName: true } } } },
    },
  });
  if (!order) return;
  const pro = order.proposal.professionalProfile.user;

  await sendEmail(
    proposalAcceptedEmail({
      to: pro.email,
      professionalName: pro.fullName,
      orderId: order.id,
      requestId: order.serviceRequestId,
      trackingCode: order.serviceRequest.trackingCode,
      requestTitle: order.serviceRequest.title,
      clientName: order.serviceRequest.client.fullName,
      totalWithVatCents: order.amountCents,
      professionalNetCents: order.professionalNetCents,
      deliveryDays: order.proposal.deliveryDays,
    })
  );
}

/** Executa uma notificação sem deixar que um erro se propague. */
export async function runNotification(name: string, fn: () => Promise<void>) {
  try {
    await fn();
  } catch (err) {
    console.error(`[email] Erro na notificação ${name}:`, err);
  }
}
