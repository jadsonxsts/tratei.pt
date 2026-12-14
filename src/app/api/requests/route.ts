import { NextRequest, NextResponse, after } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getSessionUser, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  checkAndSuspendExpiredProfessionals,
  detectBlockedContactInfo,
  moderateText,
} from "@/lib/compliance";
import { CountryCode, ProfessionalStatus, UserRole } from "@prisma/client";
import { notifyRequestCreated, runNotification } from "@/lib/notifications";
import { normalizeWhatsapp } from "@/lib/phone";

const createRequestSchema = z.object({
  // Por agora só Portugal: o valor enviado é ignorado e o pedido fica sempre em PT
  country: z.unknown().optional(),
  serviceItemId: z.string().min(1, "Selecione o serviço pretendido."),
  title: z
    .string()
    .trim()
    .min(5, "Escreva um título breve (mín. 5 caracteres).")
    .max(140),
  description: z
    .string()
    .trim()
    .min(15, "Descreva o que precisa com pelo menos 15 caracteres.")
    .max(3000),
  urgency: z
    .enum(["URGENTE", "ESTA_SEMANA", "ESTE_MES", "FLEXIVEL"])
    .optional()
    .nullable(),
  // Data pretendida (AAAA-MM-DD), escolhida no formulário; não pode ser no passado
  desiredDeadlineAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Indique uma data válida.")
    .refine((v) => !Number.isNaN(new Date(`${v}T12:00:00Z`).getTime()), "Indique uma data válida.")
    .refine((v) => {
      // Tolerância de um dia para fusos horários
      const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
      return v >= yesterday;
    }, "A data não pode ser anterior a hoje.")
    .refine((v) => {
      const max = new Date();
      max.setFullYear(max.getFullYear() + 2);
      return new Date(`${v}T12:00:00Z`) <= max;
    }, "Escolha uma data nos próximos 2 anos.")
    .optional()
    .nullable(),
  budgetEur: z.number().nonnegative().max(100000).optional().nullable(),
  documentIds: z.array(z.string()).optional().default([]),
  // Contacto do cliente (sem cadastro/senha): sempre obrigatório
  guestName: z
    .string({ required_error: "Indique o seu nome." })
    .trim()
    .min(2, "Indique o seu nome.")
    .max(120),
  guestEmail: z
    .string({ required_error: "Indique o seu email." })
    .trim()
    .email("Indique um email válido.")
    .max(200),
  guestWhatsapp: z
    .string({ required_error: "Indique o seu WhatsApp." })
    .trim()
    .min(1, "Indique o seu WhatsApp."),
});

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const scope = req.nextUrl.searchParams.get("scope");

  // scope=mine: qualquer utilizador logado vê as solicitações que ele próprio criou
  if (scope === "mine" || user.role === "CLIENT") {
    const requests = await prisma.serviceRequest.findMany({
      where: { clientUserId: user.id },
      include: {
        serviceItem: true,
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
                verifiedBadge: true,
                vatRegime: true,
                city: true,
                user: { select: { fullName: true } },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        _count: { select: { proposals: true, documents: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ requests, role: user.role });
  }

  // Profissional: vê oportunidades abertas das categorias em que está aprovado (isolamento estrito A/B/C)
  if (user.role === "PROFESSIONAL") {
    const profile = await prisma.professionalProfile.findUnique({
      where: { userId: user.id },
      include: {
        categoryApprovals: {
          where: { status: ProfessionalStatus.APPROVED },
        },
      },
    });

    if (!profile) {
      return NextResponse.json({
        requests: [],
        profileStatus: "NO_PROFILE",
        approvedCategories: [],
        blockedReason: "Conclua o seu cadastro profissional primeiro.",
      });
    }

    await checkAndSuspendExpiredProfessionals(profile.id);

    if (profile.status !== ProfessionalStatus.APPROVED) {
      return NextResponse.json({
        requests: [],
        profileStatus: profile.status,
        approvedCategories: [],
        blockedReason:
          "O seu perfil ainda aguarda aprovação manual por um administrador.",
      });
    }

    const approvedCategories = profile.categoryApprovals.map(
      (c) => c.categoryGroup
    );

    const requests = await prisma.serviceRequest.findMany({
      where: {
        status: "OPEN",
        categoryGroup: { in: approvedCategories },
      },
      // Dados privados do cliente nunca vão para profissionais
      omit: { trackingToken: true, contactWhatsapp: true, clientUserId: true },
      include: {
        serviceItem: true,
        client: { select: { fullName: true } },
        proposals: {
          where: { professionalProfileId: profile.id },
          select: {
            id: true,
            priceCents: true,
            totalWithVatCents: true,
            deliveryDays: true,
            scopeDescription: true,
            status: true,
            createdAt: true,
          },
        },
        _count: { select: { proposals: true, documents: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      requests: requests.map((r) => ({
        ...r,
        clientFirstName: r.client.fullName.split(" ")[0],
        myProposal: r.proposals[0] ?? null,
      })),
      profileStatus: profile.status,
      approvedCategories,
      role: user.role,
    });
  }

  // Admin vê todas as solicitações da plataforma
  const requests = await prisma.serviceRequest.findMany({
    include: {
      serviceItem: true,
      client: { select: { fullName: true, email: true } },
      _count: { select: { proposals: true, documents: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({
    requests: requests.map((r) => ({
      ...r,
      clientFirstName: r.client.fullName.split(" ")[0],
    })),
    role: user.role,
  });
}

export async function POST(req: NextRequest) {
  try {
    const sessionUser = await getSessionUser();

    const body = await req.json();
    const parsed = createRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          // Mostra a primeira mensagem concreta (ex.: data inválida)
          error:
            Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
            "Verifique os campos do pedido de orçamento.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const contactWhatsapp = normalizeWhatsapp(data.guestWhatsapp);
    if (!contactWhatsapp) {
      return NextResponse.json(
        {
          error:
            "Indique um WhatsApp válido, com o indicativo do país (ex.: +351 912 345 678).",
        },
        { status: 400 }
      );
    }

    // Sem login: o pedido fica associado ao email indicado. Só um cliente com
    // sessão iniciada e o mesmo email publica na própria conta.
    const normalizedEmail = data.guestEmail.toLowerCase();
    let clientUserId: string | undefined;

    if (
      sessionUser?.role === UserRole.CLIENT &&
      sessionUser.email.toLowerCase() === normalizedEmail
    ) {
      clientUserId = sessionUser.id;
    } else {
      let existingUser = await prisma.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (!existingUser) {
        const randomPass = await hashPassword(
          crypto.randomBytes(24).toString("hex")
        );
        existingUser = await prisma.user.create({
          data: {
            email: normalizedEmail,
            fullName: data.guestName,
            passwordHash: randomPass,
            role: UserRole.CLIENT,
          },
        });
      }

      clientUserId = existingUser.id;
    }

    const serviceItem = await prisma.serviceCatalogItem.findUnique({
      where: { id: data.serviceItemId },
    });

    if (!serviceItem || !serviceItem.isActive) {
      return NextResponse.json(
        { error: "Serviço selecionado inválido ou indisponível de momento." },
        { status: 400 }
      );
    }

    const contactCheck = detectBlockedContactInfo(
      `${data.title} ${data.description}`
    );
    if (contactCheck.hasBlockedContact) {
      return NextResponse.json(
        {
          error: `Não é permitido incluir contactos (${contactCheck.reasons.join(", ")}) no pedido antes do pagamento na plataforma.`,
        },
        { status: 400 }
      );
    }

    const moderation = moderateText(`${data.title} ${data.description}`);

    const budgetCents =
      typeof data.budgetEur === "number" && data.budgetEur > 0
        ? Math.round(data.budgetEur * 100)
        : null;

    const randomDigits = Math.floor(100000 + Math.random() * 900000);
    const trackingCode = `TR${randomDigits}`;
    const trackingToken = crypto.randomBytes(16).toString("hex");

    const created = await prisma.$transaction(async (tx) => {
      const request = await tx.serviceRequest.create({
        data: {
          trackingCode,
          trackingToken,
          clientUserId: clientUserId!,
          serviceItemId: serviceItem.id,
          country: CountryCode.PT,
          categoryGroup: serviceItem.categoryGroup,
          title: data.title,
          description: data.description,
          urgency: data.urgency ?? null,
          // Meio-dia UTC: a data mostrada é a mesma em qualquer fuso
          desiredDeadlineAt: data.desiredDeadlineAt
            ? new Date(`${data.desiredDeadlineAt}T12:00:00Z`)
            : null,
          budgetCents,
          contactWhatsapp,
          moderationFlagged: moderation.flagged,
          moderationNotes: moderation.flagged
            ? `Sinalizado automaticamente: ${moderation.matches.join(", ")}`
            : null,
        },
        include: {
          serviceItem: true,
        },
      });

      if (data.documentIds.length > 0) {
        await tx.encryptedDocument.updateMany({
          where: {
            id: { in: data.documentIds },
            ownerUserId: clientUserId!,
          },
          data: {
            serviceRequestId: request.id,
          },
        });
      }

      return request;
    });

    // Emails: confirmação ao cliente e aviso aos profissionais (depois da resposta)
    after(() => runNotification("request-created", () => notifyRequestCreated(created.id)));

    const trackingUrl = `/acompanhar?codigo=${encodeURIComponent(trackingCode)}&token=${encodeURIComponent(trackingToken)}`;

    return NextResponse.json(
      {
        request: created,
        trackingCode,
        trackingToken,
        trackingUrl,
        message:
          "Pedido de orçamento publicado com sucesso! Profissionais verificados nesta categoria poderão enviar propostas.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao criar pedido de orçamento:", error);
    return NextResponse.json(
      { error: "Erro interno ao publicar o pedido." },
      { status: 500 }
    );
  }
}
