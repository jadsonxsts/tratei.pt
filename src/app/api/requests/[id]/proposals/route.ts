import { NextRequest, NextResponse, after } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  canProfessionalAccessCategory,
  detectBlockedContactInfo,
  moderateText,
} from "@/lib/compliance";
import { calculatePriceWithVat } from "@/lib/format";
import { notifyProposalCreated, runNotification } from "@/lib/notifications";

const createProposalSchema = z.object({
  priceEur: z
    .number()
    .positive("Indique um preço válido superior a 0 €.")
    .max(100000, "Valor máximo excedido."),
  deliveryDays: z
    .number()
    .int()
    .min(1, "O prazo mínimo é de 1 dia.")
    .max(365, "Prazo máximo de 365 dias."),
  scopeDescription: z
    .string()
    .trim()
    .min(15, "Descreva o que está incluído na proposta (mín. 15 caracteres).")
    .max(2500),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }
    if (user.role !== "PROFESSIONAL") {
      return NextResponse.json(
        { error: "Apenas profissionais podem enviar propostas." },
        { status: 403 }
      );
    }

    const { id: serviceRequestId } = await context.params;
    const serviceRequest = await prisma.serviceRequest.findUnique({
      where: { id: serviceRequestId },
    });

    if (!serviceRequest || serviceRequest.status !== "OPEN") {
      return NextResponse.json(
        { error: "Pedido não encontrado ou já não está aberto a propostas." },
        { status: 404 }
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

    // Regra crítica: valida aprovação, categoria (A/B/C), cédula e seguro válidos
    const access = await canProfessionalAccessCategory(
      profile.id,
      serviceRequest.categoryGroup
    );
    if (!access.allowed) {
      return NextResponse.json(
        { error: access.reason ?? "Sem permissão para esta categoria." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = createProposalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Verifique os dados da proposta.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { priceEur, deliveryDays, scopeDescription } = parsed.data;

    // Proibição de partilha de contactos antes do pagamento
    const contactCheck = detectBlockedContactInfo(scopeDescription);
    if (contactCheck.hasBlockedContact) {
      return NextResponse.json(
        {
          error: `Não é permitido partilhar contactos (${contactCheck.reasons.join(", ")}) na proposta antes do pagamento na plataforma.`,
        },
        { status: 400 }
      );
    }

    // Moderação de promessas proibidas
    const moderation = moderateText(scopeDescription);
    if (moderation.flagged) {
      return NextResponse.json(
        {
          error: `A proposta contém expressões não permitidas pelas regras legais (${moderation.matches.join(", ")}). Reformule sem promessas de resultado garantido.`,
        },
        { status: 400 }
      );
    }

    // Verificar duplicidade
    const existing = await prisma.proposal.findUnique({
      where: {
        serviceRequestId_professionalProfileId: {
          serviceRequestId,
          professionalProfileId: profile.id,
        },
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Já enviou uma proposta para este pedido." },
        { status: 409 }
      );
    }

    const baseCents = Math.round(priceEur * 100);
    const vatRegime =
      profile.vatRegime === "IVA_23" ? "IVA_23" : "ISENTO_ART_53";
    const calc = calculatePriceWithVat(baseCents, vatRegime);

    const proposal = await prisma.proposal.create({
      data: {
        serviceRequestId,
        professionalProfileId: profile.id,
        priceCents: calc.baseCents,
        vatRate: calc.vatRate,
        totalWithVatCents: calc.totalCents,
        deliveryDays,
        scopeDescription,
        moderationFlagged: false,
      },
    });

    after(() => runNotification("proposal-created", () => notifyProposalCreated(proposal.id)));

    return NextResponse.json(
      {
        proposal,
        message: "Proposta enviada com sucesso ao cliente!",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao enviar proposta:", error);
    return NextResponse.json(
      { error: "Erro interno ao enviar proposta." },
      { status: 500 }
    );
  }
}
