import { NextResponse } from "next/server";
import crypto from "crypto";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { KycStatus } from "@prisma/client";

/**
 * Adaptador de verificação de identidade (KYC) via fornecedor externo.
 * Em produção, iniciar sessão Stripe Identity / Sumsub / Veriff e atualizar via webhook.
 * No MVP/dev, simula a verificação bem-sucedida e grava a referência externa.
 */
export async function POST() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (user.role !== "PROFESSIONAL") {
    return NextResponse.json(
      { error: "Apenas contas de profissional realizam verificação KYC." },
      { status: 403 }
    );
  }

  const externalRef = `kyc_ext_${crypto.randomBytes(8).toString("hex")}`;
  const now = new Date();

  const existing = await prisma.professionalProfile.findUnique({
    where: { userId: user.id },
  });

  if (existing) {
    const updated = await prisma.professionalProfile.update({
      where: { id: existing.id },
      data: {
        kycProvider: "stripe_identity_sandbox",
        kycExternalId: externalRef,
        kycStatus: KycStatus.VERIFIED,
        kycVerifiedAt: now,
      },
    });
    return NextResponse.json({
      kycStatus: updated.kycStatus,
      kycExternalId: updated.kycExternalId,
      kycVerifiedAt: updated.kycVerifiedAt,
      provider: updated.kycProvider,
    });
  }

  // Se o perfil ainda não existe no DB, devolve token assinado/referência para ser persistido no onboarding
  return NextResponse.json({
    kycStatus: KycStatus.VERIFIED,
    kycExternalId: externalRef,
    kycVerifiedAt: now.toISOString(),
    provider: "stripe_identity_sandbox",
  });
}
