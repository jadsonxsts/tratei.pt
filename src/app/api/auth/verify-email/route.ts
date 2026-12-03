import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");

  if (!token) {
    return NextResponse.json(
      { error: "Token de verificação em falta." },
      { status: 400 }
    );
  }

  const record = await prisma.emailVerificationToken.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!record) {
    return NextResponse.json(
      { error: "Token de verificação inválido." },
      { status: 404 }
    );
  }

  if (record.usedAt) {
    return NextResponse.json({
      verified: true,
      message: "O seu email já se encontra verificado.",
    });
  }

  if (record.expiresAt < new Date()) {
    return NextResponse.json(
      { error: "Este link de verificação expirou." },
      { status: 410 }
    );
  }

  await prisma.$transaction([
    prisma.emailVerificationToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: record.userId },
      data: { emailVerifiedAt: new Date() },
    }),
  ]);

  return NextResponse.json({
    verified: true,
    message: "Email verificado com sucesso!",
  });
}
