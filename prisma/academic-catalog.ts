import { ServiceCategoryGroup } from "@prisma/client";

/**
 * Assessoria Académica — serviços livres (Categoria A).
 * Enquadramento: apoio, mentoria e revisão. Nunca redação de trabalhos
 * avaliativos em nome do estudante (ver BLOCKED_PHRASES em src/lib/compliance.ts).
 */
export const ACADEMIC_CATALOG = [
  {
    slug: "candidatura-universidades",
    categoryGroup: ServiceCategoryGroup.A_FREE,
    namePt: "Candidatura a Universidades",
    nameEn: "University Applications",
    descriptionPt:
      "Escolha de cursos, prazos e documentos para o concurso de estudante internacional em Portugal ou Espanha.",
    descriptionEn:
      "Course selection, deadlines and paperwork for international student admission in Portugal or Spain.",
    commissionRate: 0.15,
    sortOrder: 30,
  },
  {
    slug: "reconhecimento-diplomas",
    categoryGroup: ServiceCategoryGroup.A_FREE,
    namePt: "Reconhecimento de Diplomas",
    nameEn: "Degree Recognition",
    descriptionPt:
      "Apoio na preparação do pedido de reconhecimento ou equivalência de graus (DGES em Portugal, homologação em Espanha).",
    descriptionEn:
      "Support preparing degree recognition or equivalence requests (DGES in Portugal, homologación in Spain).",
    commissionRate: 0.15,
    sortOrder: 31,
  },
  {
    slug: "bolsas-de-estudo",
    categoryGroup: ServiceCategoryGroup.A_FREE,
    namePt: "Bolsas de Estudo e Erasmus+",
    nameEn: "Scholarships & Erasmus+",
    descriptionPt:
      "Pesquisa de bolsas, preparação de plano de estudos e revisão da candidatura.",
    descriptionEn:
      "Scholarship search, study plan preparation and application review.",
    commissionRate: 0.15,
    sortOrder: 32,
  },
  {
    slug: "mentoria-metodologica",
    categoryGroup: ServiceCategoryGroup.A_FREE,
    namePt: "Mentoria Metodológica",
    nameEn: "Research Methodology Mentoring",
    descriptionPt:
      "Orientação na estrutura, metodologia e análise de dados de TCC, mestrado ou doutoramento. A redação é sempre do estudante.",
    descriptionEn:
      "Guidance on structure, methodology and data analysis for theses. The writing is always the student's own.",
    commissionRate: 0.15,
    sortOrder: 33,
  },
  {
    slug: "revisao-formatacao-academica",
    categoryGroup: ServiceCategoryGroup.A_FREE,
    namePt: "Revisão e Formatação Académica",
    nameEn: "Academic Proofreading & Formatting",
    descriptionPt:
      "Revisão linguística e formatação segundo normas APA, NP 405 ou ABNT para trabalhos, artigos e dissertações.",
    descriptionEn:
      "Proofreading and formatting to APA, NP 405 or ABNT for papers, articles and dissertations.",
    commissionRate: 0.15,
    sortOrder: 34,
  },
  {
    slug: "explicacoes-exames",
    categoryGroup: ServiceCategoryGroup.A_FREE,
    namePt: "Explicações e Exames de Acesso",
    nameEn: "Tutoring & Admission Exams",
    descriptionPt:
      "Explicações e preparação para exames nacionais, provas Maiores de 23 e PCE/EvAU.",
    descriptionEn:
      "Tutoring and preparation for national exams, Over-23 access exams and PCE/EvAU.",
    commissionRate: 0.15,
    sortOrder: 35,
  },
];
