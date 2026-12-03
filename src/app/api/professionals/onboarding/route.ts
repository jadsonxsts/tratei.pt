import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { professionalOnboardingSchema } from "@/lib/validators";
import {
  DocumentKind,
  KycStatus,
  ProfessionalStatus,
  ServiceCategoryGroup,
} from "@prisma/client";

export async function PUT(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }
    if (user.role !== "PROFESSIONAL") {
      return NextResponse.json(
        { error: "Apenas profissionais podem preencher este cadastro." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = professionalOnboardingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Verifique os campos obrigatórios do cadastro.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const kycExternalId =
      typeof body.kycExternalId === "string" ? body.kycExternalId : undefined;

    // Verificar documentos legais ativos obrigatórios
    const activeLegalDocs = await prisma.legalDocumentVersion.findMany({
      where: {
        id: { in: data.acceptedLegalDocumentIds },
        isActive: true,
      },
    });

    if (activeLegalDocs.length < 5) {
      return NextResponse.json(
        {
          error:
            "Todos os 5 termos e declarações legais ativos têm de ser aceites antes de submeter.",
        },
        { status: 400 }
      );
    }

    const existing = await prisma.professionalProfile.findUnique({
      where: { userId: user.id },
      include: { documents: { where: { deletedAt: null } } },
    });

    // Verificar se outro profissional já usa este NIF
    const nifConflict = await prisma.professionalProfile.findFirst({
      where: {
        nif: data.nif,
        NOT: { userId: user.id },
      },
    });
    if (nifConflict) {
      return NextResponse.json(
        { error: "Já existe um perfil registado com este NIF." },
        { status: 409 }
      );
    }

    // Se está a submeter para revisão, validar pré-requisitos obrigatórios
    const uploadedDocs = await prisma.encryptedDocument.findMany({
      where: { ownerUserId: user.id, deletedAt: null },
    });
    const docKinds = new Set(uploadedDocs.map((d) => d.kind));

    const hasKycVerified =
      existing?.kycStatus === KycStatus.VERIFIED || Boolean(kycExternalId);

    const needsRegulatedDocs = data.categories.some(
      (c) =>
        c.categoryGroup === ServiceCategoryGroup.B_LEGAL ||
        c.categoryGroup === ServiceCategoryGroup.C_ACCOUNTING
    );

    if (data.submitForReview) {
      if (!user.emailVerifiedAt) {
        return NextResponse.json(
          {
            error:
              "Confirme o seu endereço de email antes de submeter o cadastro para revisão.",
          },
          { status: 400 }
        );
      }
      if (!hasKycVerified) {
        return NextResponse.json(
          {
            error:
              "A verificação de identidade (KYC) é obrigatória antes da submissão.",
          },
          { status: 400 }
        );
      }

      if (needsRegulatedDocs) {
        if (!docKinds.has(DocumentKind.ACTIVITY_PROOF)) {
          return NextResponse.json(
            {
              error:
                "Carregue o comprovativo de atividade aberta (ENI) ou certidão da sociedade.",
            },
            { status: 400 }
          );
        }
        if (!docKinds.has(DocumentKind.PROFESSIONAL_LICENSE)) {
          return NextResponse.json(
            {
              error:
                "Carregue a cédula profissional (OA/OSAE) ou comprovativo de inscrição (OCC).",
            },
            { status: 400 }
          );
        }
        if (!docKinds.has(DocumentKind.INSURANCE_POLICY)) {
          return NextResponse.json(
            {
              error:
                "Carregue o comprovativo do seguro de responsabilidade civil profissional.",
            },
            { status: 400 }
          );
        }
      }
    }

    const nextStatus = data.submitForReview
      ? ProfessionalStatus.PENDING
      : existing?.status === ProfessionalStatus.APPROVED
        ? ProfessionalStatus.APPROVED
        : ProfessionalStatus.DRAFT;

    const ipAddress =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      req.headers.get("x-real-ip") ??
      "unknown";
    const userAgent = req.headers.get("user-agent") ?? "unknown";

    const profile = await prisma.$transaction(async (tx) => {
      const savedProfile = await tx.professionalProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          nif: data.nif,
          phone: data.phone,
          addressLine: data.addressLine,
          postalCode: data.postalCode,
          city: data.city,
          kycProvider: hasKycVerified ? "stripe_identity_sandbox" : null,
          kycExternalId: kycExternalId ?? null,
          kycStatus: hasKycVerified ? KycStatus.VERIFIED : KycStatus.NOT_STARTED,
          kycVerifiedAt: hasKycVerified ? new Date() : null,
          activityType: needsRegulatedDocs ? (data.activityType ?? null) : null,
          companyName: needsRegulatedDocs ? (data.companyName || null) : null,
          caeCode: needsRegulatedDocs ? (data.caeCode || null) : null,
          vatRegime: needsRegulatedDocs ? data.vatRegime : "ISENTO_ART_53",
          headline: data.headline,
          bio: data.bio,
          portfolioUrl: data.portfolioUrl || null,
          status: nextStatus,
          verifiedBadge: false,
          submittedAt: data.submitForReview ? new Date() : null,
        },
        update: {
          nif: data.nif,
          phone: data.phone,
          addressLine: data.addressLine,
          postalCode: data.postalCode,
          city: data.city,
          ...(kycExternalId && !existing?.kycVerifiedAt
            ? {
                kycProvider: "stripe_identity_sandbox",
                kycExternalId,
                kycStatus: KycStatus.VERIFIED,
                kycVerifiedAt: new Date(),
              }
            : {}),
          activityType: needsRegulatedDocs ? (data.activityType ?? null) : null,
          companyName: needsRegulatedDocs ? (data.companyName || null) : null,
          caeCode: needsRegulatedDocs ? (data.caeCode || null) : null,
          vatRegime: needsRegulatedDocs ? data.vatRegime : "ISENTO_ART_53",
          headline: data.headline,
          bio: data.bio,
          portfolioUrl: data.portfolioUrl || null,
          status: nextStatus,
          ...(data.submitForReview
            ? { submittedAt: new Date(), rejectedReason: null }
            : {}),
        },
      });

      // Associar documentos órfãos do utilizador ao perfil
      await tx.encryptedDocument.updateMany({
        where: { ownerUserId: user.id, professionalProfileId: null },
        data: { professionalProfileId: savedProfile.id },
      });

      // Sincronizar categorias pedidas
      const requestedGroups = data.categories.map((c) => c.categoryGroup);
      await tx.professionalCategoryApproval.deleteMany({
        where: {
          professionalProfileId: savedProfile.id,
          categoryGroup: { notIn: requestedGroups },
        },
      });

      for (const cat of data.categories) {
        await tx.professionalCategoryApproval.upsert({
          where: {
            professionalProfileId_categoryGroup: {
              professionalProfileId: savedProfile.id,
              categoryGroup: cat.categoryGroup,
            },
          },
          create: {
            professionalProfileId: savedProfile.id,
            categoryGroup: cat.categoryGroup,
            regulatoryBody: cat.regulatoryBody ?? null,
            licenseNumber: cat.licenseNumber ?? null,
            licenseExpiresAt: cat.licenseExpiresAt
              ? new Date(cat.licenseExpiresAt)
              : null,
            insuranceInsurer: cat.insuranceInsurer ?? null,
            insurancePolicyNumber: cat.insurancePolicyNumber ?? null,
            insuranceExpiresAt: cat.insuranceExpiresAt
              ? new Date(cat.insuranceExpiresAt)
              : null,
            status: ProfessionalStatus.PENDING,
          },
          update: {
            regulatoryBody: cat.regulatoryBody ?? null,
            licenseNumber: cat.licenseNumber ?? null,
            licenseExpiresAt: cat.licenseExpiresAt
              ? new Date(cat.licenseExpiresAt)
              : null,
            insuranceInsurer: cat.insuranceInsurer ?? null,
            insurancePolicyNumber: cat.insurancePolicyNumber ?? null,
            insuranceExpiresAt: cat.insuranceExpiresAt
              ? new Date(cat.insuranceExpiresAt)
              : null,
            status: ProfessionalStatus.PENDING,
          },
        });
      }

      // Gravar log imutável de aceites legais (versão + data + IP + SHA-256)
      for (const doc of activeLegalDocs) {
        const contentHash = crypto
          .createHash("sha256")
          .update(doc.contentPt)
          .digest("hex");

        await tx.legalAcceptance.upsert({
          where: {
            userId_legalDocumentVersionId: {
              userId: user.id,
              legalDocumentVersionId: doc.id,
            },
          },
          create: {
            userId: user.id,
            legalDocumentVersionId: doc.id,
            ipAddress,
            userAgent,
            contentHash,
          },
          update: {}, // Log imutável: mantém o primeiro aceite desta versão
        });
      }

      if (data.submitForReview) {
        await tx.auditLog.create({
          data: {
            userId: user.id,
            action: "PROFESSIONAL_SUBMITTED_FOR_REVIEW",
            entityType: "ProfessionalProfile",
            entityId: savedProfile.id,
            metadata: {
              categories: requestedGroups,
              acceptedLegalVersions: activeLegalDocs.map(
                (d) => `${d.type}@${d.version}`
              ),
            },
            ipAddress,
          },
        });
      }

      return savedProfile;
    });

    return NextResponse.json({
      profile,
      message: data.submitForReview
        ? "Cadastro submetido com sucesso! Um administrador irá verificar a sua documentação."
        : "Rascunho guardado com sucesso.",
    });
  } catch (error) {
    console.error("Erro no onboarding do profissional:", error);
    return NextResponse.json(
      { error: "Erro interno ao guardar o cadastro." },
      { status: 500 }
    );
  }
}
