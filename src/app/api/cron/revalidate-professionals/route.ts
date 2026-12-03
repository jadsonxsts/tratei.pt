import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { checkAndSuspendExpiredProfessionals } from "@/lib/compliance";

/**
 * Job de revalidação anual e suspensão automática (cédula / seguro expirados).
 * Pode ser invocado via Cron externo (Bearer CRON_SECRET) ou por um Admin autenticado.
 */
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  let authorized = false;
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    authorized = true;
  } else {
    const user = await getSessionUser();
    if (user?.role === "ADMIN") {
      authorized = true;
    }
  }

  if (!authorized) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const result = await checkAndSuspendExpiredProfessionals();
  return NextResponse.json({
    ok: true,
    checkedAt: new Date().toISOString(),
    ...result,
  });
}
