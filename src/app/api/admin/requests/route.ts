import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** Lista todas as solicitações para o painel de administração. */
export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Acesso reservado a administradores." },
      { status: 403 }
    );
  }

  const requests = await prisma.serviceRequest.findMany({
    select: {
      id: true,
      trackingCode: true,
      country: true,
      categoryGroup: true,
      title: true,
      status: true,
      urgency: true,
      desiredDeadlineAt: true,
      moderationFlagged: true,
      contactWhatsapp: true,
      createdAt: true,
      serviceItem: { select: { slug: true, namePt: true } },
      client: { select: { fullName: true, email: true } },
      _count: { select: { proposals: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ requests });
}
