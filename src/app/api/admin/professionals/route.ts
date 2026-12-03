import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProfessionalStatus } from "@prisma/client";
import { checkAndSuspendExpiredProfessionals } from "@/lib/compliance";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Acesso reservado a administradores." },
      { status: 403 }
    );
  }

  // Garante que expirações de cédula/seguro estão atualizadas ao abrir o painel
  await checkAndSuspendExpiredProfessionals();

  const statusParam = req.nextUrl.searchParams.get("status");
  const statusFilter =
    statusParam &&
    Object.values(ProfessionalStatus).includes(statusParam as ProfessionalStatus)
      ? (statusParam as ProfessionalStatus)
      : undefined;

  const professionals = await prisma.professionalProfile.findMany({
    where: statusFilter ? { status: statusFilter } : undefined,
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          emailVerifiedAt: true,
          createdAt: true,
        },
      },
      categoryApprovals: true,
      documents: {
        where: { deletedAt: null },
        select: { id: true, kind: true, originalFileName: true, createdAt: true },
      },
    },
    orderBy: [{ submittedAt: "desc" }, { createdAt: "desc" }],
  });

  const counts = await prisma.professionalProfile.groupBy({
    by: ["status"],
    _count: { _all: true },
  });

  return NextResponse.json({ professionals, counts });
}
