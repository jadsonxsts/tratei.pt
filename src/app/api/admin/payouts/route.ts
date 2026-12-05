import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listEarnings } from "@/lib/earnings";

/** Todos os pedidos contratados com o estado do repasse ao profissional. */
export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Acesso reservado a administradores." }, { status: 403 });
  }
  return NextResponse.json(await listEarnings());
}
