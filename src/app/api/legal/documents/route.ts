import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { LegalDocumentType } from "@prisma/client";

const PROVIDER_LEGAL_TYPES: LegalDocumentType[] = [
  LegalDocumentType.PROVIDER_TERMS,
  LegalDocumentType.NO_UNAUTHORIZED_PRACTICE,
  LegalDocumentType.NO_UNLICENSED_ADVERTISING,
  LegalDocumentType.ANTI_CIRCUMVENTION,
  LegalDocumentType.PROVIDER_RGPD,
];

export async function GET() {
  const documents = await prisma.legalDocumentVersion.findMany({
    where: {
      isActive: true,
      type: { in: PROVIDER_LEGAL_TYPES },
    },
    orderBy: { type: "asc" },
  });

  return NextResponse.json({ documents });
}
