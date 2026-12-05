/**
 * Áreas de serviço apresentadas ao cliente.
 *
 * As áreas são apenas uma organização visual: o isolamento legal continua a
 * ser feito pelo `ServiceCategoryGroup` (A livre, B jurídica, C contabilística)
 * de cada item do catálogo. Várias áreas podem partilhar o mesmo grupo legal.
 */

export type CategoryGroup = "A_FREE" | "B_LEGAL" | "C_ACCOUNTING";

export type ServiceAreaId =
  | "documentacao"
  | "carreira"
  | "academica"
  | "juridico"
  | "fiscal";

export interface ServiceArea {
  id: ServiceAreaId;
  name: string;
  shortName: string;
  tagline: string;
  categoryGroup: CategoryGroup;
  regulated: boolean;
  /** Quem presta o serviço, mostrado no selo do cartão. */
  providerLabel: string;
  /** Serviço sugerido ao clicar no CTA da área. */
  defaultSlug: string;
  slugs: string[];
  /** Cor de destaque (hex) usada em ícones, selos e gradientes. */
  accent: string;
}

export const SERVICE_AREAS: ServiceArea[] = [
  {
    id: "juridico",
    name: "Jurídico & Imigração",
    shortName: "Jurídico",
    tagline: "Vistos, residência, nacionalidade e processos judiciais.",
    categoryGroup: "B_LEGAL",
    regulated: true,
    providerLabel: "Advogados OA · Solicitadores OSAE",
    defaultSlug: "assessoria-migracao",
    slugs: [
      "assessoria-migracao",
      "assessoria-visto",
      "nacionalidade-portuguesa",
      "autorizacao-de-residencia",
      "reagrupamento-familiar",
      "intimacao-aima",
      "transcricao-de-casamento",
      "reconhecimento-de-divorcio",
      "acoes-judiciais-sentenca",
    ],
    accent: "#0F4C5C",
  },
  {
    id: "fiscal",
    name: "Contabilidade & Fiscal",
    shortName: "Fiscal",
    tagline: "Abrir atividade, IRS e contabilidade organizada.",
    categoryGroup: "C_ACCOUNTING",
    regulated: true,
    providerLabel: "Contabilistas Certificados OCC",
    defaultSlug: "abertura-de-atividade",
    slugs: ["abertura-de-atividade", "declaracao-irs", "contabilidade-mensal"],
    accent: "#0E7C66",
  },
  {
    id: "academica",
    name: "Assessoria Académica",
    shortName: "Académica",
    tagline:
      "Candidaturas, reconhecimento de diplomas, mentoria e revisão de trabalhos.",
    categoryGroup: "A_FREE",
    regulated: false,
    providerLabel: "Mentores e revisores verificados",
    defaultSlug: "candidatura-universidades",
    slugs: [
      "candidatura-universidades",
      "reconhecimento-diplomas",
      "bolsas-de-estudo",
      "mentoria-metodologica",
      "revisao-formatacao-academica",
      "explicacoes-exames",
    ],
    accent: "#6D4AFF",
  },
  {
    id: "documentacao",
    name: "Documentação & Cidadania",
    shortName: "Documentação",
    tagline: "Certidões, agendamentos, genealogia e formulários.",
    categoryGroup: "A_FREE",
    regulated: false,
    providerLabel: "Especialistas verificados",
    defaultSlug: "documentacoes",
    slugs: [
      "documentacoes",
      "emissao-de-documentos",
      "pesquisa-genealogica",
      "agendamentos",
      "apoio-preenchimento-formularios",
    ],
    accent: "#D96B43",
  },
  {
    id: "carreira",
    name: "Carreira & Idiomas",
    shortName: "Carreira",
    tagline: "Currículo europeu, LinkedIn, cartas e aulas de português.",
    categoryGroup: "A_FREE",
    regulated: false,
    providerLabel: "Especialistas verificados",
    defaultSlug: "curriculo-europeu",
    slugs: [
      "curriculo-europeu",
      "carta-de-motivacao",
      "otimizacao-linkedin",
      "aulas-de-portugues",
    ],
    accent: "#C2410C",
  },
];

const FALLBACK_AREA: Record<CategoryGroup, ServiceAreaId> = {
  A_FREE: "documentacao",
  B_LEGAL: "juridico",
  C_ACCOUNTING: "fiscal",
};

export function getAreaById(id: string | null | undefined) {
  return SERVICE_AREAS.find((a) => a.id === id);
}

/** Área de um item do catálogo (pelo slug; senão, pelo grupo legal). */
export function getAreaForItem(item: {
  slug: string;
  categoryGroup: CategoryGroup;
}): ServiceArea {
  const bySlug = SERVICE_AREAS.find((a) => a.slugs.includes(item.slug));
  if (bySlug) return bySlug;
  return getAreaById(FALLBACK_AREA[item.categoryGroup])!;
}

/** Agrupa itens do catálogo por área, na ordem de SERVICE_AREAS e dos slugs. */
export function groupCatalogByArea<
  T extends { slug: string; categoryGroup: CategoryGroup },
>(items: T[]): { area: ServiceArea; items: T[] }[] {
  return SERVICE_AREAS.map((area) => {
    const areaItems = items
      .filter((i) => getAreaForItem(i).id === area.id)
      .sort((a, b) => {
        const ia = area.slugs.indexOf(a.slug);
        const ib = area.slugs.indexOf(b.slug);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      });
    return { area, items: areaItems };
  }).filter((g) => g.items.length > 0);
}

/** Nomes legíveis para a landing page (sem depender da base de dados). */
export const AREA_SERVICE_NAMES: Record<ServiceAreaId, string[]> = {
  juridico: [
    "Assessoria em Migração e Visto",
    "Nacionalidade e Autorização de Residência",
    "Reagrupamento Familiar",
    "Intimação AIMA",
    "Transcrição de Casamento e Divórcio",
    "Ações Judiciais / Revisão de Sentença",
  ],
  fiscal: ["Abrir Atividade", "Declaração de IRS", "Contabilidade Mensal"],
  academica: [
    "Candidatura a Universidades (PT/ES)",
    "Reconhecimento de Diplomas",
    "Bolsas de Estudo e Erasmus+",
    "Mentoria Metodológica (TCC, Mestrado)",
    "Revisão e Formatação (APA, NP 405)",
    "Explicações e Exames de Acesso",
  ],
  documentacao: [
    "Documentações e Dossiês",
    "Emissão de Certidões",
    "Pesquisa Genealógica",
    "Agendamentos",
    "Apoio em Formulários",
  ],
  carreira: [
    "Currículo Europeu (Europass)",
    "Carta de Motivação",
    "Otimização de LinkedIn",
    "Aulas de Português (CIPLE)",
  ],
};
