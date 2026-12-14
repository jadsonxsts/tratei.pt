/**
 * Conteúdo da homepage (PT-PT), partilhado entre a página (cliente) e os
 * dados estruturados para SEO (servidor), para que digam sempre o mesmo.
 */

import type { ServiceAreaId } from "./service-areas";

export const SITE_NAME = "Tratei.pt";
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://tratei.pt").replace(/\/$/, "");
export const CONTACT_EMAIL = "contato@tratei.pt";

export const HOME_TITLE =
  "Tratei.pt — Ajuda com documentação, imigração e burocracia em Portugal";
export const HOME_DESCRIPTION =
  "Peça ajuda com AIMA, NIF, IRS, nacionalidade, diplomas, explicações e apoio académico. Receba propostas de profissionais verificados em Portugal. Pedido grátis.";

export const HOME_KEYWORDS = [
  "ajuda com documentação em Portugal",
  "apoio a imigrantes em Portugal",
  "autorização de residência AIMA",
  "nacionalidade portuguesa",
  "reagrupamento familiar",
  "pedir NIF",
  "NISS Segurança Social",
  "número de utente SNS",
  "declaração de IRS",
  "abrir atividade nas Finanças",
  "reconhecimento de diplomas",
  "candidatura a universidades em Portugal",
  "explicações",
  "explicador",
  "apoio académico",
  "explicações para exames nacionais",
  "revisão de dissertação",
  "estudantes internacionais Portugal",
  "advogado de imigração",
  "contabilista certificado",
  "solicitador",
  "burocracia em Portugal",
];

/* ------------------------------------------------------------------ */
/* Para quem é                                                          */
/* ------------------------------------------------------------------ */

export interface Persona {
  id: "imigrantes" | "estudantes" | "residentes" | "independentes";
  title: string;
  lead: string;
  tasks: string[];
  area: ServiceAreaId;
  cta: string;
  accent: string;
}

export const PERSONAS: Persona[] = [
  {
    id: "imigrantes",
    title: "Imigrantes e famílias",
    lead: "Acabou de chegar ou está a regularizar a sua situação? Tenha alguém que conhece os procedimentos ao seu lado.",
    tasks: [
      "Autorização de residência e renovações na AIMA",
      "Reagrupamento familiar",
      "Nacionalidade portuguesa",
      "NIF, NISS e número de utente do SNS",
    ],
    area: "juridico",
    cta: "Pedir apoio de imigração",
    accent: "#0F4C5C",
  },
  {
    id: "estudantes",
    title: "Estudantes",
    lead: "Vai estudar em Portugal ou já cá está? Organize candidaturas, equivalências e prazos sem perder nada.",
    tasks: [
      "Candidatura a universidades e politécnicos",
      "Reconhecimento e equivalência de diplomas",
      "Bolsas de estudo e Erasmus+",
      "Explicações e preparação para exames",
      "Mentoria e revisão de trabalhos (a autoria é sempre sua)",
    ],
    area: "academica",
    cta: "Pedir apoio académico",
    accent: "#6D4AFF",
  },
  {
    id: "residentes",
    title: "Residentes e particulares",
    lead: "Os papéis do dia a dia também contam: certidões, registos, formulários e marcações que ninguém tem tempo para tratar.",
    tasks: [
      "Certidões, registos e dossiês",
      "Transcrição de casamento e reconhecimento de divórcio",
      "Preenchimento de formulários oficiais",
      "Marcações em serviços públicos",
    ],
    area: "documentacao",
    cta: "Pedir apoio com documentos",
    accent: "#D96B43",
  },
  {
    id: "independentes",
    title: "Trabalhadores independentes",
    lead: "Vai passar recibos verdes ou abrir um pequeno negócio? Comece com as obrigações fiscais em ordem.",
    tasks: [
      "Abertura de atividade nas Finanças",
      "Declaração de IRS",
      "Contabilidade organizada e IVA",
      "Currículo europeu e carta de motivação",
    ],
    area: "fiscal",
    cta: "Pedir apoio fiscal",
    accent: "#0E7C66",
  },
];

/* ------------------------------------------------------------------ */
/* Situações do dia a dia (atalhos para o serviço certo)                */
/* ------------------------------------------------------------------ */

export interface EverydayTask {
  label: string;
  hint: string;
  /** Slug do catálogo: abre o pedido já com o serviço escolhido. */
  slug: string;
}

export const EVERYDAY_TASKS: EverydayTask[] = [
  { label: "Autorização de residência", hint: "Pedidos e renovações na AIMA", slug: "autorizacao-de-residencia" },
  { label: "Processo parado na AIMA", hint: "Intimação e acompanhamento jurídico", slug: "intimacao-aima" },
  { label: "Nacionalidade portuguesa", hint: "Análise do caso e instrução do processo", slug: "nacionalidade-portuguesa" },
  { label: "Reagrupamento familiar", hint: "Trazer cônjuge, filhos ou pais", slug: "reagrupamento-familiar" },
  { label: "Vistos para Portugal", hint: "Trabalho, estudo, D7 e procura de trabalho", slug: "assessoria-visto" },
  { label: "Pedir o NIF", hint: "Número de contribuinte, também à distância", slug: "documentacoes" },
  { label: "NISS e Segurança Social", hint: "Inscrição e formulários", slug: "apoio-preenchimento-formularios" },
  { label: "Número de utente do SNS", hint: "Inscrição no centro de saúde", slug: "agendamentos" },
  { label: "Certidões e registos", hint: "Nascimento, casamento, registo criminal", slug: "emissao-de-documentos" },
  { label: "Transcrição de casamento", hint: "Casamentos celebrados no estrangeiro", slug: "transcricao-de-casamento" },
  { label: "Reconhecimento de diplomas", hint: "Equivalências e registo de grau", slug: "reconhecimento-diplomas" },
  { label: "Candidatura à universidade", hint: "Estudante internacional e concursos", slug: "candidatura-universidades" },
  { label: "Explicações", hint: "Exames nacionais, Maiores de 23 e disciplinas", slug: "explicacoes-exames" },
  { label: "Mentoria académica", hint: "Metodologia para dissertação e tese", slug: "mentoria-metodologica" },
  { label: "Revisão e formatação", hint: "Normas APA e NP 405, revisão linguística", slug: "revisao-formatacao-academica" },
  { label: "Bolsas de estudo", hint: "Candidaturas a bolsas e Erasmus+", slug: "bolsas-de-estudo" },
  { label: "Abrir atividade", hint: "Recibos verdes nas Finanças", slug: "abertura-de-atividade" },
  { label: "Entregar o IRS", hint: "Declaração anual e reembolsos", slug: "declaracao-irs" },
  { label: "Exame de português (CIPLE)", hint: "Preparação para nacionalidade e residência", slug: "aulas-de-portugues" },
  { label: "Currículo europeu", hint: "Europass, LinkedIn e carta de motivação", slug: "curriculo-europeu" },
];

/* ------------------------------------------------------------------ */
/* Perguntas frequentes (também publicadas como FAQPage para SEO)       */
/* ------------------------------------------------------------------ */

export interface FaqItem {
  q: string;
  a: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    q: "O que é o Tratei.pt?",
    a: "É uma plataforma que liga quem precisa de ajuda com documentação e burocracia em Portugal a profissionais verificados: advogados, solicitadores, contabilistas certificados e especialistas em documentação, apoio académico e carreira. Descreve o seu caso uma vez, recebe propostas com preço e prazo, e escolhe com quem quer avançar.",
  },
  {
    q: "Quem pode pedir ajuda?",
    a: "Qualquer pessoa: imigrantes e as suas famílias, estudantes nacionais e internacionais, residentes e trabalhadores independentes. Não precisa de criar conta nem palavra-passe. Basta indicar o nome, o WhatsApp e o email para receber o código do pedido e as propostas.",
  },
  {
    q: "Quanto custa pedir um orçamento?",
    a: "Pedir orçamento é gratuito e sem compromisso. Só paga se aceitar uma proposta, e o valor final aparece sempre em euros, com o IVA indicado, antes de decidir.",
  },
  {
    q: "Como funciona o pagamento protegido?",
    a: "Paga por MB WAY, referência Multibanco, cartão ou PIX, através do nosso parceiro de pagamentos. O valor fica retido na plataforma e só é libertado ao profissional depois de confirmar que recebeu o serviço. Se algo não estiver bem, não confirme a entrega e fale connosco através de contato@tratei.pt.",
  },
  {
    q: "O Tratei trata diretamente com a AIMA, as Finanças ou a Segurança Social?",
    a: "Não. O Tratei não é um serviço público nem um escritório de advogados: é uma plataforma de intermediação. Quem acompanha o seu caso é o profissional que escolher. Os prazos e as decisões dependem sempre das entidades públicas, por isso ninguém na plataforma pode garantir um resultado.",
  },
  {
    q: "Como sei que o advogado ou o contabilista está habilitado?",
    a: "Nas áreas jurídica e fiscal, nenhum profissional vê pedidos ou envia propostas sem verificação de identidade, cédula ativa na Ordem dos Advogados, na OSAE ou na Ordem dos Contabilistas Certificados, seguro de responsabilidade civil e validação manual no registo público da respetiva Ordem.",
  },
  {
    q: "A Assessoria Académica faz o meu trabalho ou a minha tese?",
    a: "Não. Os mentores ajudam com candidaturas, reconhecimento de diplomas, metodologia, revisão linguística e formatação, mas a autoria é sempre do estudante. Propostas para redigir trabalhos avaliados em nome do estudante são bloqueadas pela moderação.",
  },
  {
    q: "Como acompanho o meu pedido?",
    a: "Assim que publica o pedido, recebe por email um código (TR seguido de seis números) e um link pessoal. Sempre que chega uma proposta, avisamos por email. Depois de aceitar uma proposta, fala com o profissional num chat dentro da plataforma, onde também recebe a entrega final.",
  },
  {
    q: "Os meus documentos pessoais ficam seguros?",
    a: "Sim. Os documentos são cifrados (AES-256-GCM), ficam acessíveis apenas a si e ao profissional que contratar, e pode pedir a sua eliminação a qualquer momento, nos termos do RGPD.",
  },
];
