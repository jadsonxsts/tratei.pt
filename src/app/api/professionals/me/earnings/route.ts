import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listEarnings } from "@/lib/earnings";

/** Saldos do profissional: em curso, em retenção (15 dias), disponível e repassado. */
export async function GET() {
  const user = await getSessionUser();
  if (!user || !user.professionalProfile) {
    return NextResponse.json({ error: "Acesso reservado a profissionais." }, { status: 403 });
  }
  const data = await listEarnings({ professionalProfileId: user.professionalProfile.id });
  // Sem dados de outros profissionais nem email próprio repetido
  return NextResponse.json({
    ...data,
    rows: data.rows
      .filter((r) => r.stage !== "AWAITING_PAYMENT")
      .map(({ professionalEmail: _e, professionalName: _n, ...r }) => r),
  });
}
