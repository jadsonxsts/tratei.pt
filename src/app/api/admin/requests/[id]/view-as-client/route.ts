import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Devolve o link de acompanhamento do cliente para o admin pré-visualizar a
 * solicitação exatamente como o cliente a vê. Cada acesso fica registado no
 * AuditLog, porque o link dá acesso aos dados pessoais do cliente.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Acesso reservado a administradores." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const request = await prisma.serviceRequest.findUnique({
    where: { id },
    select: {
      id: true,
      trackingCode: true,
      trackingToken: true,
      client: { select: { email: true } },
    },
  });
  if (!request) {
    return NextResponse.json(
      { error: "Solicitação não encontrada." },
      { status: 404 }
    );
  }

  const codigo =
    request.trackingCode ?? `TR${request.id.slice(-6).toUpperCase()}`;
  const qs = new URLSearchParams({ codigo });
  if (request.trackingToken) qs.set("token", request.trackingToken);
  else qs.set("email", request.client.email);
  qs.set("preview", "admin");

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: "ADMIN_VIEW_AS_CLIENT",
      entityType: "ServiceRequest",
      entityId: request.id,
      metadata: { trackingCode: codigo },
      ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    },
  });

  return NextResponse.json({ url: `/acompanhar?${qs.toString()}` });
}
