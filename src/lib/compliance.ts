import { prisma } from "./prisma";
import {
  ProfessionalStatus,
  ServiceCategoryGroup,
} from "@prisma/client";
export { PUBLIC_REGISTRY_URLS } from "./constants";

/**
 * Palavras-chave proibidas/sinalizadas em títulos, descrições e propostas
 * para reduzir risco legal (promessas de resultado ou usurpação de funções).
 */
const BLOCKED_PHRASES = [
  "garantimos a autorização",
  "garantimos autorização",
  "garantia de aprovação",
  "aprovação garantida",
  "100% garantido",
  "sem advogado",
  "dispensa advogado",
  "tratamos da sua autorização de residência",
  "obtemos o seu visto garantido",
  "fazemos nif",
  "tratamos do nif",
  "tratamos do niss",
  // Integridade académica: mentoria e revisão sim, redação por terceiros não
  "fazemos o seu tcc",
  "fazemos o teu tcc",
  "fazemos a sua tese",
  "escrevemos a sua tese",
  "escrevemos a sua dissertação",
  "fazemos a sua dissertação",
  "escrevemos o seu trabalho",
  "fazemos o seu trabalho académico",
];

export function moderateText(text: string): {
  flagged: boolean;
  matches: string[];
} {
  const normalized = text.toLowerCase();
  const matches = BLOCKED_PHRASES.filter((phrase) =>
    normalized.includes(phrase)
  );
  return {
    flagged: matches.length > 0,
    matches,
  };
}

/**
 * Deteta tentativas de partilha de contactos no chat antes do pagamento
 * (telefone, email, links externos, menções a WhatsApp/Telegram).
 */
export function detectBlockedContactInfo(text: string): {
  hasBlockedContact: boolean;
  reasons: string[];
} {
  const reasons: string[] = [];

  // Emails
  if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text)) {
    reasons.push("endereço de email");
  }
  // Telefones (PT e internacionais)
  if (/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,3}\)?[\s.-]?)?\d{3}[\s.-]?\d{3}[\s.-]?\d{3}/.test(text)) {
    reasons.push("número de telefone");
  }
  // URLs / Links
  if (/(https?:\/\/|www\.|[a-z0-9-]+\.(pt|com|net|org|io|me)\b)/i.test(text)) {
    reasons.push("link externo");
  }
  // Apps de mensagens externas
  if (/\b(whatsapp|whats|telegram|instagram|insta|facebook|linkedin\.com)\b/i.test(text)) {
    reasons.push("canal de contacto externo");
  }

  return {
    hasBlockedContact: reasons.length > 0,
    reasons,
  };
}

/**
 * Verifica se um profissional específico (ou todos os aprovados) tem cédula,
 * seguro de responsabilidade civil ou revalidação anual expirados.
 * Se expirado, suspende automaticamente a conta e regista log de auditoria.
 */
export async function checkAndSuspendExpiredProfessionals(
  professionalProfileId?: string
): Promise<{ suspendedCount: number; suspendedIds: string[] }> {
  const now = new Date();

  const profiles = await prisma.professionalProfile.findMany({
    where: {
      ...(professionalProfileId ? { id: professionalProfileId } : {}),
      status: ProfessionalStatus.APPROVED,
    },
    include: {
      categoryApprovals: true,
    },
  });

  const suspendedIds: string[] = [];

  for (const profile of profiles) {
    const reasons: string[] = [];

    if (profile.nextRevalidationAt && profile.nextRevalidationAt <= now) {
      reasons.push("Prazo de revalidação anual expirado");
    }

    for (const cat of profile.categoryApprovals) {
      if (cat.status !== ProfessionalStatus.APPROVED) continue;

      if (
        cat.categoryGroup === ServiceCategoryGroup.B_LEGAL ||
        cat.categoryGroup === ServiceCategoryGroup.C_ACCOUNTING
      ) {
        if (cat.licenseExpiresAt && cat.licenseExpiresAt <= now) {
          reasons.push(
            `Cédula profissional (${cat.regulatoryBody ?? cat.categoryGroup}) expirada`
          );
        }
        if (cat.insuranceExpiresAt && cat.insuranceExpiresAt <= now) {
          reasons.push(
            `Seguro de responsabilidade civil (${cat.categoryGroup}) expirado`
          );
        }
      }
    }

    if (reasons.length > 0) {
      const reasonText = `Suspensão automática: ${reasons.join("; ")}.`;

      await prisma.$transaction([
        prisma.professionalProfile.update({
          where: { id: profile.id },
          data: {
            status: ProfessionalStatus.SUSPENDED,
            verifiedBadge: false,
            suspendedAt: now,
            suspensionReason: reasonText,
          },
        }),
        prisma.auditLog.create({
          data: {
            action: "AUTO_SUSPEND_EXPIRED_CREDENTIALS",
            entityType: "ProfessionalProfile",
            entityId: profile.id,
            metadata: { reasons },
          },
        }),
      ]);

      suspendedIds.push(profile.id);
    }
  }

  return {
    suspendedCount: suspendedIds.length,
    suspendedIds,
  };
}

/**
 * Regra crítica de negócio:
 * Verifica se o profissional está aprovado e habilitado a ver/enviar propostas numa categoria.
 * - Profissionais sem aprovação manual nunca veem pedidos.
 * - Pedidos B e C nunca são acessíveis a profissionais da categoria A ou sem cédula/seguro válidos.
 */
export async function canProfessionalAccessCategory(
  professionalProfileId: string,
  categoryGroup: ServiceCategoryGroup
): Promise<{ allowed: boolean; reason?: string }> {
  // Garante que expirações são verificadas em tempo real
  await checkAndSuspendExpiredProfessionals(professionalProfileId);

  const profile = await prisma.professionalProfile.findUnique({
    where: { id: professionalProfileId },
    include: {
      categoryApprovals: {
        where: { categoryGroup },
      },
    },
  });

  if (!profile) {
    return { allowed: false, reason: "Perfil profissional inexistente." };
  }
  if (profile.status !== ProfessionalStatus.APPROVED) {
    return {
      allowed: false,
      reason: `O seu perfil encontra-se no estado ${profile.status}. Apenas profissionais aprovados podem ver pedidos ou enviar propostas.`,
    };
  }

  const approval = profile.categoryApprovals[0];
  if (!approval || approval.status !== ProfessionalStatus.APPROVED) {
    return {
      allowed: false,
      reason:
        "Não tem habilitação aprovada para esta categoria de serviços.",
    };
  }

  if (
    categoryGroup === ServiceCategoryGroup.B_LEGAL ||
    categoryGroup === ServiceCategoryGroup.C_ACCOUNTING
  ) {
    const now = new Date();
    if (!approval.licenseNumber || !approval.registryVerifiedAt) {
      return {
        allowed: false,
        reason: "Cédula profissional ainda não verificada no registo público.",
      };
    }
    if (approval.licenseExpiresAt && approval.licenseExpiresAt <= now) {
      return { allowed: false, reason: "Cédula profissional expirada." };
    }
    if (
      !approval.insurancePolicyNumber ||
      !approval.insuranceExpiresAt ||
      approval.insuranceExpiresAt <= now
    ) {
      return {
        allowed: false,
        reason: "Seguro de responsabilidade civil inválido ou expirado.",
      };
    }
  }

  return { allowed: true };
}
