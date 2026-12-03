import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkAndSuspendExpiredProfessionals } from "@/lib/compliance";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (user.role !== "PROFESSIONAL" && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Acesso reservado a profissionais." }, { status: 403 });
  }

  const existing = await prisma.professionalProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });

  if (existing) {
    // Executa validação de expiração em tempo real (revalidação anual / seguro / cédula)
    await checkAndSuspendExpiredProfessionals(existing.id);
  }

  const profile = await prisma.professionalProfile.findUnique({
    where: { userId: user.id },
    include: {
      categoryApprovals: true,
      documents: {
        where: { deletedAt: null },
        select: {
          id: true,
          kind: true,
          originalFileName: true,
          mimeType: true,
          sizeBytes: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      },
      reviewLogs: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          previousStatus: true,
          newStatus: true,
          reason: true,
          createdAt: true,
        },
      },
      proposals: {
        orderBy: { createdAt: "desc" },
        take: 10,
        include: {
          serviceRequest: {
            select: {
              id: true,
              trackingCode: true,
              title: true,
              country: true,
              serviceItem: { select: { namePt: true } },
            },
          },
        },
      },
    },
  });

  const acceptances = await prisma.legalAcceptance.findMany({
    where: { userId: user.id },
    include: {
      legalDocumentVersion: {
        select: {
          id: true,
          type: true,
          version: true,
          titlePt: true,
          needsLawyerReview: true,
        },
      },
    },
    orderBy: { acceptedAt: "desc" },
  });

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      emailVerifiedAt: user.emailVerifiedAt,
    },
    profile,
    acceptances,
  });
}
