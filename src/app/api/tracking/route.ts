import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

function safeTokenEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Endpoint público protegido por:
 * 1) Link seguro: ?codigo=TR123456&token=<32-hex-chars> (recomendado, não expõe email)
 * 2) Consulta manual: ?codigo=TR123456&email=cliente@exemplo.pt (exige ambos válidos)
 * Nunca permite acesso apenas com o código TR.
 */
export async function GET(req: NextRequest) {
  const codigo = req.nextUrl.searchParams.get("codigo")?.trim().toUpperCase();
  const token = req.nextUrl.searchParams.get("token")?.trim();
  const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();

  if (!codigo || (!token && !email)) {
    return NextResponse.json(
      {
        error:
          "Acesso negado: é obrigatório o código da solicitação acompanhado do token de segurança ou do email utilizado.",
      },
      { status: 400 }
    );
  }

  const request = await prisma.serviceRequest.findFirst({
    where: {
      OR: [{ trackingCode: codigo }, { id: codigo }],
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
          proposalId: true,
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
      { error: "Solicitação não encontrada ou credenciais inválidas." },
      { status: 404 }
    );
  }

  // Validação obrigatória do segundo fator (token criptográfico OU email do titular)
  let authorized = false;
  if (token && request.trackingToken) {
    authorized = safeTokenEquals(token, request.trackingToken);
  } else if (email) {
    authorized = request.client.email.toLowerCase() === email;
  }

  if (!authorized) {
    return NextResponse.json(
      {
        error:
          "Token de segurança ou email inválido para esta solicitação.",
      },
      { status: 403 }
    );
  }

  const recommendedProposal =
    request.proposals.find((p) => p.professionalProfile.verifiedBadge) ??
    request.proposals[0] ??
    null;

  return NextResponse.json({
    request: {
      id: request.id,
      trackingCode:
        request.trackingCode ?? `TR${request.id.slice(-6).toUpperCase()}`,
      trackingToken: request.trackingToken ?? null,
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
