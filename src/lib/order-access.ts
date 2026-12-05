import crypto from "crypto";
import type { NextRequest } from "next/server";
import { getSessionUser } from "./auth";
import { prisma } from "./prisma";

export type OrderRole = "CLIENT" | "PROFESSIONAL" | "ADMIN";

export function safeTokenEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifica se quem faz o pedido é o cliente dono da solicitação.
 * Aceita sessão do próprio cliente ou o token secreto do link de
 * acompanhamento (clientes sem palavra-passe).
 *
 * Um administrador com sessão ativa nunca é tratado como cliente, mesmo que
 * use o link do cliente: no modo "ver como cliente" só pode ler.
 */
export async function isRequestClient(
  req: NextRequest,
  request: { clientUserId: string; trackingToken: string | null }
): Promise<{ ok: boolean; sessionRole: string | null }> {
  const user = await getSessionUser();
  if (user?.role === "ADMIN") return { ok: false, sessionRole: "ADMIN" };
  if (user && user.id === request.clientUserId) {
    return { ok: true, sessionRole: user.role };
  }
  const token = req.nextUrl.searchParams.get("token");
  if (token && request.trackingToken && safeTokenEquals(token, request.trackingToken)) {
    return { ok: true, sessionRole: user?.role ?? null };
  }
  return { ok: false, sessionRole: user?.role ?? null };
}

/**
 * Resolve o papel de quem acede a um pedido contratado (Order):
 * - CLIENT: dono da solicitação (sessão ou token do link)
 * - PROFESSIONAL: autor da proposta aceite
 * - ADMIN: só leitura
 */
export async function getOrderAccess(req: NextRequest, orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      serviceRequest: {
        select: {
          id: true,
          clientUserId: true,
          trackingToken: true,
          status: true,
          title: true,
          client: { select: { fullName: true } },
        },
      },
      proposal: {
        select: {
          professionalProfile: {
            select: { id: true, userId: true, user: { select: { fullName: true } } },
          },
        },
      },
    },
  });
  if (!order) return null;

  const user = await getSessionUser();
  const proUserId = order.proposal.professionalProfile.userId;

  let role: OrderRole | null = null;
  let actingUserId: string | null = null;

  if (user?.role === "ADMIN") {
    role = "ADMIN";
    actingUserId = user.id;
  } else if (user && user.id === proUserId) {
    role = "PROFESSIONAL";
    actingUserId = user.id;
  } else {
    const client = await isRequestClient(req, order.serviceRequest);
    if (client.ok) {
      role = "CLIENT";
      actingUserId = order.serviceRequest.clientUserId;
    }
  }

  if (!role || !actingUserId) return null;
  return { order, role, actingUserId };
}
