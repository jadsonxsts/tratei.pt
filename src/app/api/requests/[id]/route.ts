import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canProfessionalAccessCategory } from "@/lib/compliance";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id } = await context.params;

  const request = await prisma.serviceRequest.findUnique({
    where: { id },
    include: {
      serviceItem: true,
      client: { select: { id: true, fullName: true } },
      documents: {
        where: { deletedAt: null },
        select: {
          id: true,
          originalFileName: true,
          sizeBytes: true,
          createdAt: true,
        },
      },
      proposals: {
        include: {
          professionalProfile: {
            select: {
              id: true,
              userId: true,
              headline: true,
              verifiedBadge: true,
              vatRegime: true,
              city: true,
              user: { select: { fullName: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      order: { select: { id: true, proposalId: true } },
    },
  });

  if (!request) {
    return NextResponse.json(
      { error: "Solicitação não encontrada." },
      { status: 404 }
    );
  }

  const isOwner = request.clientUserId === user.id;
  const isAdmin = user.role === "ADMIN";

  let canSubmitProposal = false;
  let professionalVatRegime: "IVA_23" | "ISENTO_ART_53" = "ISENTO_ART_53";
  let myProposal = null;

  if (!isOwner && !isAdmin) {
    if (user.role !== "PROFESSIONAL") {
      return NextResponse.json(
        { error: "Sem permissão para visualizar esta solicitação." },
        { status: 403 }
      );
    }

    const profile = await prisma.professionalProfile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Complete o seu cadastro profissional primeiro." },
        { status: 403 }
      );
    }

    const access = await canProfessionalAccessCategory(
      profile.id,
      request.categoryGroup
    );
    if (!access.allowed) {
      return NextResponse.json(
        {
          error:
            access.reason ??
            "Não tem permissão aprovada para aceder a pedidos desta categoria.",
        },
        { status: 403 }
      );
    }

    canSubmitProposal = request.status === "OPEN";
    professionalVatRegime =
      profile.vatRegime === "IVA_23" ? "IVA_23" : "ISENTO_ART_53";
    myProposal =
      request.proposals.find((p) => p.professionalProfileId === profile.id) ??
      null;
  }

  return NextResponse.json({
    request: {
      id: request.id,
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
      clientFirstName: request.client.fullName.split(" ")[0],
      // Documentos só visíveis ao próprio autor ou admin antes da contratação
      documents: isOwner || isAdmin ? request.documents : [],
      documentCount: request.documents.length,
      // Propostas de outros profissionais só visíveis ao autor ou admin
      proposals: isOwner || isAdmin ? request.proposals : [],
    },
    viewer: {
      isOwner,
      isAdmin,
      canSubmitProposal,
      professionalVatRegime,
      myProposal,
      // Chat do pedido: visível ao profissional contratado, ao cliente e ao admin
      orderId:
        request.order &&
        (isOwner || isAdmin || myProposal?.id === request.order.proposalId)
          ? request.order.id
          : null,
    },
  });
}
