import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Endpoint público (protegido por par trackingCode + email do cliente)
 * para o cliente acompanhar o andamento da sua solicitação e ver propostas
 * através do link direto: /acompanhar?codigo=TR123456&email=cliente@exemplo.pt
 */
export async function GET(req: NextRequest) {
  const codigo = req.nextUrl.searchParams.get("codigo")?.trim().toUpperCase();
  const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();

  if (!codigo || !email) {
    return NextResponse.json(
      { error: "Informe o código da solicitação e o email utilizado." },
      { status: 400 }
    );
  }

  const request = await prisma.serviceRequest.findFirst({
    where: {
      OR: [{ trackingCode: codigo }, { id: codigo }],
      client: {
        email: { equals: email, mode: "insensitive" },
      },
    },
    include: {
      serviceItem: true,
      client: { select: { fullName: true, email: true } },
      documents: {
        where: { deletedAt: null },
        select: { id: true, originalFileName: true, createdAt: true },
      },
      proposals: {
        include: {
          professionalProfile: {
            select: {
              id: true,
              headline: true,
              bio: true,
              verifiedBadge: true,
              vatRegime: true,
              city: true,
              user: { select: { fullName: true } },
            },
          },
        },
        orderBy: [{ totalWithVatCents: "asc" }, { createdAt: "desc" }],
      },
      order: {
        select: {
          id: true,
          paymentStatus: true,
          amountCents: true,
          paidAt: true,
          deliveredAt: true,
          confirmedAt: true,
        },
      },
    },
  });

  if (!request) {
    return NextResponse.json(
      {
        error:
          "Não encontrámos nenhuma solicitação com este código e email. Verifique os dados informados.",
      },
      { status: 404 }
    );
  }

  // Seleciona automaticamente a proposta recomendada (verificada com melhor custo-benefício)
  const recommendedProposal =
    request.proposals.find((p) => p.professionalProfile.verifiedBadge) ??
    request.proposals[0] ??
    null;

  return NextResponse.json({
    request: {
      id: request.id,
      trackingCode:
        request.trackingCode ?? `TR${request.id.slice(-6).toUpperCase()}`,
      country: request.country,
      categoryGroup: request.categoryGroup,
      title: request.title,
      description: request.description,
      urgency: request.urgency,
      desiredDeadlineAt: request.desiredDeadlineAt,
      budgetCents: request.budgetCents,
      status: request.status,
      createdAt: request.createdAt,
      serviceItem: request.serviceItem,
      clientName: request.client.fullName,
      clientEmail: request.client.email,
      documents: request.documents,
      proposals: request.proposals,
      order: request.order,
    },
    recommendedProposalId: recommendedProposal?.id ?? null,
  });
}
