import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Acesso reservado a administradores." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const profile = await prisma.professionalProfile.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          emailVerifiedAt: true,
          createdAt: true,
          legalAcceptances: {
            include: {
              legalDocumentVersion: {
                select: {
                  type: true,
                  version: true,
                  titlePt: true,
                  needsLawyerReview: true,
                },
              },
            },
            orderBy: { acceptedAt: "desc" },
          },
        },
      },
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
        include: {
          adminUser: {
            select: { fullName: true, email: true },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!profile) {
    return NextResponse.json(
      { error: "Profissional não encontrado." },
      { status: 404 }
    );
  }

  return NextResponse.json({ profile });
}
