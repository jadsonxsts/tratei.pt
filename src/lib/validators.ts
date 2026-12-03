import { z } from "zod";
import {
  ActivityType,
  RegulatoryBody,
  ServiceCategoryGroup,
} from "@prisma/client";

/**
 * Valida NIF português (9 dígitos com dígito de controlo módulo 11).
 */
export function isValidPortugueseNIF(nif: string): boolean {
  const cleaned = nif.replace(/\s+/g, "");
  if (!/^\d{9}$/.test(cleaned)) return false;

  const firstDigit = Number(cleaned[0]);
  const validFirstDigits = [1, 2, 3, 5, 6, 8, 9];
  if (!validFirstDigits.includes(firstDigit)) return false;

  let sum = 0;
  for (let i = 0; i < 8; i++) {
    sum += Number(cleaned[i]) * (9 - i);
  }
  const mod11 = sum % 11;
  const checkDigit = mod11 < 2 ? 0 : 11 - mod11;

  return checkDigit === Number(cleaned[8]);
}

export const registerSchema = z.object({
  fullName: z.string().trim().min(3, "Indique o seu nome completo."),
  email: z.string().trim().email("Indique um endereço de email válido."),
  password: z
    .string()
    .min(8, "A palavra-passe deve ter pelo menos 8 caracteres."),
  role: z.enum(["CLIENT", "PROFESSIONAL"]),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Email inválido."),
  password: z.string().min(1, "Indique a palavra-passe."),
});

export const categorySelectionSchema = z.object({
  categoryGroup: z.nativeEnum(ServiceCategoryGroup),
  regulatoryBody: z.nativeEnum(RegulatoryBody).optional().nullable(),
  licenseNumber: z.string().trim().optional().nullable(),
  licenseExpiresAt: z.string().optional().nullable(),
  insuranceInsurer: z.string().trim().optional().nullable(),
  insurancePolicyNumber: z.string().trim().optional().nullable(),
  insuranceExpiresAt: z.string().optional().nullable(),
});

export const professionalOnboardingSchema = z
  .object({
    // Passo 1: Identidade
    nif: z
      .string()
      .trim()
      .refine(isValidPortugueseNIF, "NIF português inválido (9 dígitos)."),
    phone: z
      .string()
      .trim()
      .min(9, "Indique um número de telefone válido (ex.: +351 912 345 678)."),
    addressLine: z.string().trim().min(5, "Indique a sua morada completa."),
    postalCode: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{3}$/, "Código postal deve ter o formato XXXX-XXX."),
    city: z.string().trim().min(2, "Indique a localidade."),

    // Passo 2: Atividade (obrigatório apenas para categorias reguladas B e C)
    activityType: z.nativeEnum(ActivityType).optional().nullable(),
    companyName: z.string().trim().optional().nullable(),
    caeCode: z.string().trim().optional().nullable(),
    vatRegime: z.enum(["IVA_23", "ISENTO_ART_53"]).default("ISENTO_ART_53"),

    // Perfil
    headline: z
      .string()
      .trim()
      .min(3, "Escreva um título profissional (mínimo 3 caracteres).")
      .max(140),
    bio: z
      .string()
      .trim()
      .min(10, "Descreva a sua experiência profissional (mínimo 10 caracteres).")
      .max(1500),
    portfolioUrl: z
      .string()
      .trim()
      .url("URL de portfólio inválido (inclua https://).")
      .optional()
      .nullable()
      .or(z.literal("")),

    // Passo 3: Categorias
    categories: z
      .array(categorySelectionSchema)
      .min(1, "Selecione pelo menos uma categoria de serviços."),

    // Passo 4: Aceites legais (IDs das versões ativas)
    acceptedLegalDocumentIds: z
      .array(z.string().min(1))
      .min(5, "É obrigatório aceitar todas as declarações e termos legais."),

    submitForReview: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    const hasRegulatedCategory = data.categories.some(
      (c) =>
        c.categoryGroup === ServiceCategoryGroup.B_LEGAL ||
        c.categoryGroup === ServiceCategoryGroup.C_ACCOUNTING
    );

    if (hasRegulatedCategory) {
      if (!data.activityType) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["activityType"],
          message:
            "Selecione o tipo de atividade (ENI ou Sociedade) para categorias reguladas.",
        });
      }
      if (!data.caeCode || !/^\d{5}$/.test(data.caeCode)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["caeCode"],
          message: "O código CAE deve ter 5 dígitos (ex.: 69101).",
        });
      }
      if (data.activityType === ActivityType.SOCIEDADE && !data.companyName) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["companyName"],
          message: "Para sociedades, indique a denominação social.",
        });
      }
    }

    const now = new Date();

    for (let i = 0; i < data.categories.length; i++) {
      const cat = data.categories[i];
      if (cat.categoryGroup === ServiceCategoryGroup.B_LEGAL) {
        if (
          cat.regulatoryBody !== RegulatoryBody.OA &&
          cat.regulatoryBody !== RegulatoryBody.OSAE
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["categories", i, "regulatoryBody"],
            message:
              "Categoria B exige inscrição na Ordem dos Advogados (OA) ou OSAE.",
          });
        }
        if (!cat.licenseNumber || cat.licenseNumber.length < 3) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["categories", i, "licenseNumber"],
            message: "Indique o número de cédula profissional (OA ou OSAE).",
          });
        }
      }

      if (cat.categoryGroup === ServiceCategoryGroup.C_ACCOUNTING) {
        if (cat.regulatoryBody !== RegulatoryBody.OCC) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["categories", i, "regulatoryBody"],
            message:
              "Categoria C exige inscrição na Ordem dos Contabilistas Certificados (OCC).",
          });
        }
        if (!cat.licenseNumber || cat.licenseNumber.length < 3) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["categories", i, "licenseNumber"],
            message: "Indique o número de inscrição na OCC.",
          });
        }
      }

      // Seguro obrigatório para B e C
      if (
        cat.categoryGroup === ServiceCategoryGroup.B_LEGAL ||
        cat.categoryGroup === ServiceCategoryGroup.C_ACCOUNTING
      ) {
        if (!cat.insuranceInsurer || !cat.insurancePolicyNumber) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["categories", i, "insurancePolicyNumber"],
            message:
              "Seguro de responsabilidade civil profissional é obrigatório para categorias B e C.",
          });
        }
        if (!cat.insuranceExpiresAt) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["categories", i, "insuranceExpiresAt"],
            message: "Indique a data de validade do seguro.",
          });
        } else if (new Date(cat.insuranceExpiresAt) <= now) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["categories", i, "insuranceExpiresAt"],
            message: "A data de validade do seguro tem de ser futura.",
          });
        }
        if (!cat.licenseExpiresAt) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["categories", i, "licenseExpiresAt"],
            message: "Indique a data de validade / próxima revalidação da cédula.",
          });
        } else if (new Date(cat.licenseExpiresAt) <= now) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["categories", i, "licenseExpiresAt"],
            message: "A data de validade da cédula tem de ser futura.",
          });
        }
      }
    }
  });

export const adminDecisionSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT", "SUSPEND"]),
  reason: z.string().trim().optional(),
  registryCheckUrls: z.record(z.string(), z.string()).optional(),
  checklist: z
    .object({
      identityKycChecked: z.boolean().default(false),
      activityProofChecked: z.boolean().default(false),
      licensePublicRegistryChecked: z.boolean().default(false),
      insuranceValidityChecked: z.boolean().default(false),
      legalAcceptancesChecked: z.boolean().default(false),
    })
    .optional(),
});
