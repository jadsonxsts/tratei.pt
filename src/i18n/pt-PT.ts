export const ptPT = {
  brand: {
    name: "Tratei",
    tagline: "Profissionais verificados em Portugal, num só lugar.",
    intermediationNotice:
      "O Tratei é uma plataforma de intermediação. Os serviços são prestados por profissionais independentes.",
    lawyerReviewTag: "A validar por advogado",
  },
  nav: {
    howItWorks: "Como funciona",
    services: "Serviços",
    forProfessionals: "Sou Profissional",
    login: "Entrar",
    register: "Criar conta",
    dashboard: "Meu Painel",
    admin: "Administração",
    logout: "Sair",
  },
  categories: {
    A_FREE: {
      code: "Categoria A",
      label: "Serviços Livres",
      short: "Carreira, formulários e língua",
      requirement: "Declaração de atividade aberta e portfólio.",
    },
    B_LEGAL: {
      code: "Categoria B",
      label: "Serviços Jurídicos (Regulados)",
      short: "Advogados e Solicitadores",
      requirement:
        "Exige cédula ativa da Ordem dos Advogados (OA) ou OSAE verificada manualmente e seguro de responsabilidade civil.",
    },
    C_ACCOUNTING: {
      code: "Categoria C",
      label: "Contabilidade e Fiscalidade (Regulados)",
      short: "Contabilistas Certificados",
      requirement:
        "Exige inscrição ativa na Ordem dos Contabilistas Certificados (OCC) verificada manualmente e seguro de responsabilidade civil.",
    },
  },
  statuses: {
    DRAFT: "Rascunho",
    PENDING: "Pendente de verificação",
    APPROVED: "Aprovado",
    SUSPENDED: "Suspenso",
    REJECTED: "Rejeitado",
  },
} as const;

export type Dictionary = typeof ptPT;
