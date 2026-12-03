import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminDecisionSchema } from "@/lib/validators";
import { ProfessionalStatus, ServiceCategoryGroup } from "@prisma/client";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Acesso reservado a administradores." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = adminDecisionSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados de decisão inválidos.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const profile = await prisma.professionalProfile.findUnique({
    where: { id },
    include: { categoryApprovals: true },
  });

  if (!profile) {
    return NextResponse.json(
      { error: "Perfil profissional não encontrado." },
      { status: 404 }
    );
  }

  const { decision, reason, checklist, registryCheckUrls } = parsed.data;

  if ((decision === "REJECT" || decision === "SUSPEND") && !reason) {
    return NextResponse.json(
      { error: "Indique o motivo da rejeição ou suspensão." },
      { status: 400 }
    );
  }

  const hasRegulatedCategory = profile.categoryApprovals.some(
    (c) =>
      c.categoryGroup === ServiceCategoryGroup.B_LEGAL ||
      c.categoryGroup === ServiceCategoryGroup.C_ACCOUNTING
  );

  if (decision === "APPROVE" && hasRegulatedCategory && checklist) {
    if (
      !checklist.licensePublicRegistryChecked ||
      !checklist.insuranceValidityChecked
    ) {
      return NextResponse.json(
        {
          error:
            "Para categorias reguladas (B ou C), confirme a verificação da cédula no registo público e a validade do seguro.",
        },
        { status: 400 }
      );
    }
  }

  const now = new Date();
  const oneYearFromNow = new Date(now);
  oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);

  const newStatus =
    decision === "APPROVE"
      ? ProfessionalStatus.APPROVED
      : decision === "REJECT"
        ? ProfessionalStatus.REJECTED
        : ProfessionalStatus.SUSPENDED;

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.professionalProfile.update({
      where: { id: profile.id },
      data: {
        status: newStatus,
        verifiedBadge: decision === "APPROVE",
        approvedAt: decision === "APPROVE" ? now : profile.approvedAt,
        nextRevalidationAt:
          decision === "APPROVE" ? oneYearFromNow : profile.nextRevalidationAt,
        suspendedAt: decision === "SUSPEND" ? now : null,
        suspensionReason: decision === "SUSPEND" ? reason : null,
        rejectedReason: decision === "REJECT" ? reason : null,
      },
    });

    for (const cat of profile.categoryApprovals) {
      await tx.professionalCategoryApproval.update({
        where: { id: cat.id },
        data: {
          status: newStatus,
          ...(decision === "APPROVE"
            ? {
                registryVerifiedAt: now,
                registryVerifiedById: admin.id,
                registryCheckUrl:
                  registryCheckUrls?.[cat.categoryGroup] ??
                  cat.registryCheckUrl,
              }
            : {}),
        },
      });
    }

    await tx.professionalReviewLog.create({
      data: {
        professionalProfileId: profile.id,
        adminUserId: admin.id,
        previousStatus: profile.status,
        newStatus,
        checklistJson: checklist ?? undefined,
        reason: reason ?? null,
      },
    });

    await tx.auditLog.create({
      data: {
        userId: admin.id,
        action: `ADMIN_${decision}_PROFESSIONAL`,
        entityType: "ProfessionalProfile",
        entityId: profile.id,
        metadata: { previousStatus: profile.status, newStatus, reason },
      },
    });

    return saved;
  });

  return NextResponse.json({
    profile: updated,
    message:
      decision === "APPROVE"
        ? "Profissional aprovado e selo 'Profissional verificado' ativado."
        : decision === "REJECT"
          ? "Cadastro rejeitado com motivo registado."
          : "Profissional suspenso com sucesso.",
  });
}
