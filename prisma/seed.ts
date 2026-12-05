import {
  PrismaClient,
  ServiceCategoryGroup,
  LegalDocumentType,
  UserRole,
  ActivityType,
  KycStatus,
  ProfessionalStatus,
  RegulatoryBody,
} from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { ACADEMIC_CATALOG } from "./academic-catalog";
import { seedDemoRequests } from "./demo-requests";

const prisma = new PrismaClient();

const LEGAL_DISCLAIMER_HEADER =
  "⚠️ [TEXTO PROVISÓRIO — A VALIDAR POR ADVOGADO ANTES DO LANÇAMENTO EM PRODUÇÃO]\n\n";

async function main() {
  console.log("A semear a base de dados do Tratei.pt no Neon Postgres...");

  // 1. Catálogo de Serviços (Organizado por Categoria A, B e C)
  const catalogItems = [
    // Categoria A — Livres
    {
      slug: "documentacoes",
      categoryGroup: ServiceCategoryGroup.A_FREE,
      namePt: "Documentações",
      nameEn: "Documentation Support",
      descriptionPt:
        "Organização, conferência e preparação de dossiês documentais para Portugal ou Espanha.",
      descriptionEn:
        "Organization and review of document checklists for Portugal or Spain.",
      commissionRate: 0.15,
      sortOrder: 1,
    },
    {
      slug: "agendamentos",
      categoryGroup: ServiceCategoryGroup.A_FREE,
      namePt: "Agendamentos",
      nameEn: "Appointments",
      descriptionPt:
        "Apoio administrativo na marcação de agendamentos e atendimentos.",
      descriptionEn:
        "Administrative support for booking official appointments.",
      commissionRate: 0.15,
      sortOrder: 2,
    },
    {
      slug: "pesquisa-genealogica",
      categoryGroup: ServiceCategoryGroup.A_FREE,
      namePt: "Pesquisa Genealógica",
      nameEn: "Genealogical Research",
      descriptionPt:
        "Localização de certidões antigas, arquivos paroquiais e árvores genealógicas.",
      descriptionEn:
        "Search for ancestral records, archives and family trees.",
      commissionRate: 0.15,
      sortOrder: 3,
    },
    {
      slug: "emissao-de-documentos",
      categoryGroup: ServiceCategoryGroup.A_FREE,
      namePt: "Emissão de Documentos",
      nameEn: "Document Issuance",
      descriptionPt:
        "Pedido e obtenção de certidões de nascimento, casamento, registos e documentos.",
      descriptionEn:
        "Request and retrieval of civil certificates and official records.",
      commissionRate: 0.15,
      sortOrder: 4,
    },
    {
      slug: "curriculo-europeu",
      categoryGroup: ServiceCategoryGroup.A_FREE,
      namePt: "Currículo Europeu (Europass)",
      nameEn: "European CV (Europass)",
      descriptionPt:
        "Elaboração ou revisão de currículo adaptado ao mercado europeu.",
      descriptionEn:
        "Drafting or review of a CV tailored to the European job market.",
      commissionRate: 0.15,
      sortOrder: 5,
    },
    {
      slug: "carta-de-motivacao",
      categoryGroup: ServiceCategoryGroup.A_FREE,
      namePt: "Carta de Motivação",
      nameEn: "Cover Letter",
      descriptionPt:
        "Redação personalizada de carta de motivação para candidaturas.",
      descriptionEn:
        "Tailored cover letter for job or academic applications.",
      commissionRate: 0.15,
      sortOrder: 6,
    },
    {
      slug: "otimizacao-linkedin",
      categoryGroup: ServiceCategoryGroup.A_FREE,
      namePt: "Otimização de LinkedIn",
      nameEn: "LinkedIn Optimization",
      descriptionPt:
        "Melhoria de perfil e posicionamento no LinkedIn para recrutadores.",
      descriptionEn:
        "Profile and positioning optimization for recruiters.",
      commissionRate: 0.15,
      sortOrder: 7,
    },
    {
      slug: "apoio-preenchimento-formularios",
      categoryGroup: ServiceCategoryGroup.A_FREE,
      namePt: "Apoio em Formulários",
      nameEn: "Form-Filling Assistance",
      descriptionPt:
        "Apoio administrativo e linguístico no preenchimento de formulários não jurídicos.",
      descriptionEn:
        "Administrative and linguistic support for non-legal forms.",
      commissionRate: 0.15,
      sortOrder: 8,
    },
    {
      slug: "aulas-de-portugues",
      categoryGroup: ServiceCategoryGroup.A_FREE,
      namePt: "Aulas de Português",
      nameEn: "Portuguese Lessons",
      descriptionPt:
        "Aulas digitais de português europeu (incluindo preparação A1/A2/CIPLE).",
      descriptionEn:
        "Online European Portuguese lessons (including A1/A2/CIPLE).",
      commissionRate: 0.15,
      sortOrder: 9,
    },

    // Categoria B — Regulados (Advogado OA ou Solicitador OSAE)
    {
      slug: "assessoria-migracao",
      categoryGroup: ServiceCategoryGroup.B_LEGAL,
      namePt: "Assessoria em Migração",
      nameEn: "Immigration Legal Advisory",
      descriptionPt:
        "Encontre advogados ou solicitadores verificados para planeamento e regularização migratória.",
      descriptionEn:
        "Find verified lawyers or solicitors for immigration planning.",
      commissionRate: 0.10,
      sortOrder: 10,
    },
    {
      slug: "assessoria-visto",
      categoryGroup: ServiceCategoryGroup.B_LEGAL,
      namePt: "Assessoria em Visto",
      nameEn: "Visa Legal Advisory",
      descriptionPt:
        "Encontre advogados ou solicitadores verificados para vistos (D7, D8, trabalho, estudo e outros).",
      descriptionEn:
        "Find verified lawyers or solicitors for visa applications.",
      commissionRate: 0.10,
      sortOrder: 11,
    },
    {
      slug: "nacionalidade-portuguesa",
      categoryGroup: ServiceCategoryGroup.B_LEGAL,
      namePt: "Nacionalidade",
      nameEn: "Citizenship / Nationality",
      descriptionPt:
        "Encontre advogados ou solicitadores verificados para pedidos de nacionalidade.",
      descriptionEn:
        "Find verified lawyers or solicitors for nationality applications.",
      commissionRate: 0.10,
      sortOrder: 12,
    },
    {
      slug: "autorizacao-de-residencia",
      categoryGroup: ServiceCategoryGroup.B_LEGAL,
      namePt: "Autorização de Residência",
      nameEn: "Residence Permit",
      descriptionPt:
        "Encontre advogados ou solicitadores verificados para pedidos e renovações de residência.",
      descriptionEn:
        "Find verified lawyers or solicitors for residence permits.",
      commissionRate: 0.10,
      sortOrder: 13,
    },
    {
      slug: "reagrupamento-familiar",
      categoryGroup: ServiceCategoryGroup.B_LEGAL,
      namePt: "Reagrupamento Familiar",
      nameEn: "Family Reunification",
      descriptionPt:
        "Encontre advogados ou solicitadores verificados para reagrupamento familiar.",
      descriptionEn:
        "Find verified lawyers or solicitors for family reunification.",
      commissionRate: 0.10,
      sortOrder: 14,
    },
    {
      slug: "transcricao-de-casamento",
      categoryGroup: ServiceCategoryGroup.B_LEGAL,
      namePt: "Transcrição de Casamento",
      nameEn: "Marriage Transcription",
      descriptionPt:
        "Encontre advogados ou solicitadores verificados para transcrição de casamento no registo civil.",
      descriptionEn:
        "Find verified lawyers or solicitors for marriage transcription.",
      commissionRate: 0.10,
      sortOrder: 15,
    },
    {
      slug: "reconhecimento-de-divorcio",
      categoryGroup: ServiceCategoryGroup.B_LEGAL,
      namePt: "Reconhecimento de Divórcio",
      nameEn: "Divorce Recognition",
      descriptionPt:
        "Encontre advogados verificados para revisão e confirmação de divórcio estrangeiro.",
      descriptionEn:
        "Find verified lawyers for foreign divorce recognition.",
      commissionRate: 0.10,
      sortOrder: 16,
    },
    {
      slug: "acoes-judiciais-sentenca",
      categoryGroup: ServiceCategoryGroup.B_LEGAL,
      namePt: "Ações Judiciais / Reconhecimento de Sentença",
      nameEn: "Legal Actions & Judgment Recognition",
      descriptionPt:
        "Encontre advogados verificados para ações judiciais e revisão de sentença estrangeira.",
      descriptionEn:
        "Find verified lawyers for court actions and foreign judgment recognition.",
      commissionRate: 0.10,
      sortOrder: 17,
    },
    {
      slug: "intimacao-aima",
      categoryGroup: ServiceCategoryGroup.B_LEGAL,
      namePt: "Intimação AIMA",
      nameEn: "AIMA Judicial Summons",
      descriptionPt:
        "Encontre advogados verificados para intimação judicial junto da AIMA.",
      descriptionEn:
        "Find verified lawyers for judicial summons regarding AIMA delays.",
      commissionRate: 0.10,
      sortOrder: 18,
    },

    // Categoria C — Regulados (Contabilista Certificado OCC)
    {
      slug: "abertura-de-atividade",
      categoryGroup: ServiceCategoryGroup.C_ACCOUNTING,
      namePt: "Abrir Atividade",
      nameEn: "Open Freelance Activity",
      descriptionPt:
        "Encontre contabilistas certificados verificados para enquadramento fiscal e abertura de atividade.",
      descriptionEn:
        "Find verified certified accountants for tax framing and activity opening.",
      commissionRate: 0.12,
      sortOrder: 19,
    },
    {
      slug: "declaracao-irs",
      categoryGroup: ServiceCategoryGroup.C_ACCOUNTING,
      namePt: "Declaração de IRS",
      nameEn: "IRS Tax Return",
      descriptionPt:
        "Encontre contabilistas certificados verificados para preparação e submissão de IRS.",
      descriptionEn:
        "Find verified certified accountants for tax return filing.",
      commissionRate: 0.12,
      sortOrder: 20,
    },
    {
      slug: "contabilidade-mensal",
      categoryGroup: ServiceCategoryGroup.C_ACCOUNTING,
      namePt: "Contabilidade",
      nameEn: "Accounting",
      descriptionPt:
        "Encontre contabilistas certificados verificados para acompanhamento contabilístico.",
      descriptionEn:
        "Find verified certified accountants for ongoing accounting.",
      commissionRate: 0.12,
      sortOrder: 21,
    },

    // Categoria A — Assessoria Académica
    ...ACADEMIC_CATALOG,
  ];

  for (const item of catalogItems) {
    await prisma.serviceCatalogItem.upsert({
      where: { slug: item.slug },
      update: item,
      create: item,
    });
  }

  // 2. Documentos Legais Versionados (Todos marcados como A VALIDAR POR ADVOGADO)
  const legalDocs = [
    {
      type: LegalDocumentType.PROVIDER_TERMS,
      version: "1.0.0-draft",
      titlePt: "Termos e Condições para Prestadores de Serviços",
      contentPt:
        LEGAL_DISCLAIMER_HEADER +
        "1. Natureza da Plataforma: O Tratei atua exclusivamente como plataforma tecnológica de intermediação entre clientes e profissionais independentes.\n" +
        "2. Prestação em Nome Próprio: O Profissional declara que presta os seus serviços em nome próprio, com total autonomia técnica e jurídica, assumindo integral responsabilidade pela execução, faturação (com IVA aplicável nos termos do CIVA) e qualidade do serviço.\n" +
        "3. Comissão e Pagamentos: Os pagamentos são processados por prestador de serviços de pagamento licenciado (ex.: Stripe Connect / Mangopay), ficando retidos até confirmação da entrega pelo cliente. A plataforma retém apenas a comissão acordada.\n" +
        "4. Revalidação Anual: O Profissional compromete-se a manter atualizados os seus dados fiscais, cédula profissional (quando aplicável) e apólice de seguro de responsabilidade civil profissional, aceitando a suspensão automática em caso de caducidade.",
    },
    {
      type: LegalDocumentType.NO_UNAUTHORIZED_PRACTICE,
      version: "1.0.0-draft",
      titlePt: "Declaração de Não Prática de Atos Reservados",
      contentPt:
        LEGAL_DISCLAIMER_HEADER +
        "Declaro, sob compromisso de honra e nos termos da Lei n.º 49/2004 (Atos Próprios dos Advogados e dos Solicitadores) e do Estatuto da Ordem dos Contabilistas Certificados, que:\n" +
        "a) Não praticarei quaisquer atos próprios ou reservados a profissões reguladas para as quais não possua habilitação válida e verificada na plataforma;\n" +
        "b) Não aceitarei pedidos nem prestarei serviços fora das categorias (A, B ou C) em que me encontro formalmente aprovado no Tratei;\n" +
        "c) Reconheço que a violação desta declaração implica a suspensão imediata e definitiva da conta, sem prejuízo de comunicação às autoridades competentes.",
    },
    {
      type: LegalDocumentType.NO_UNLICENSED_ADVERTISING,
      version: "1.0.0-draft",
      titlePt: "Compromisso de Publicidade Licenciada e Sem Garantias Ilícitas",
      contentPt:
        LEGAL_DISCLAIMER_HEADER +
        "O Profissional compromete-se a:\n" +
        "a) Não anunciar, oferecer nem insinuar a prestação de serviços jurídicos (Categoria B) ou de contabilidade certificada (Categoria C) sem a respetiva cédula ativa e verificada;\n" +
        "b) Não fazer promessas de resultado garantido perante entidades públicas (ex.: 'garantimos autorização de residência', 'aprovação 100% garantida'), respeitando os deveres deontológicos e a legislação portuguesa.",
    },
    {
      type: LegalDocumentType.ANTI_CIRCUMVENTION,
      version: "1.0.0-draft",
      titlePt: "Regra de Integridade e Não Contorno da Plataforma",
      contentPt:
        LEGAL_DISCLAIMER_HEADER +
        "1. É estritamente proibida a partilha de números de telefone, endereços de email, redes sociais, WhatsApp ou links externos antes da aceitação e pagamento da proposta na plataforma.\n" +
        "2. O Profissional compromete-se a não desviar clientes angariados através do Tratei para contratação ou pagamento fora da plataforma.\n" +
        "3. O incumprimento desta regra pode originar suspensão da conta e retenção de valores em disputa conforme os Termos.",
    },
    {
      type: LegalDocumentType.PROVIDER_RGPD,
      version: "1.0.0-draft",
      titlePt: "Acordo de Proteção de Dados Pessoais (RGPD)",
      contentPt:
        LEGAL_DISCLAIMER_HEADER +
        "Nos termos do Regulamento (UE) 2016/679 (RGPD) e da Lei n.º 58/2019:\n" +
        "1. O Profissional atua como Responsável pelo Tratamento autónomo relativamente aos documentos e dados pessoais dos clientes que receba para a prestação do serviço contratado.\n" +
        "2. O Profissional compromete-se a utilizar os documentos exclusivamente para a finalidade contratada, a garantir sigilo profissional e medidas técnicas adequadas, e a eliminar os ficheiros quando solicitado pelo titular ou findo o prazo legal de conservação.",
    },
  ];

  const createdLegalDocs = [];
  for (const doc of legalDocs) {
    const saved = await prisma.legalDocumentVersion.upsert({
      where: {
        type_version: { type: doc.type, version: doc.version },
      },
      update: {
        titlePt: doc.titlePt,
        contentPt: doc.contentPt,
        needsLawyerReview: true,
        isActive: true,
      },
      create: {
        ...doc,
        needsLawyerReview: true,
        isActive: true,
      },
    });
    createdLegalDocs.push(saved);
  }

  // 3. Utilizadores de demonstração (Admin + Profissional Pendente + Profissional Aprovado)
  const adminPasswordHash = await bcrypt.hash("AdminTratei2026!", 10);
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@tratei.pt" },
    update: {},
    create: {
      email: "admin@tratei.pt",
      passwordHash: adminPasswordHash,
      fullName: "Administrador Tratei",
      role: UserRole.ADMIN,
      emailVerifiedAt: new Date(),
    },
  });

  // Profissional Pendente (Advogada - Categoria B) para testar revisão manual no Painel Admin
  const pendingPass = await bcrypt.hash("ProTratei2026!", 10);
  const pendingUser = await prisma.user.upsert({
    where: { email: "dra.ines.silva@exemplo.pt" },
    update: {},
    create: {
      email: "dra.ines.silva@exemplo.pt",
      passwordHash: pendingPass,
      fullName: "Inês Catarina Silva",
      role: UserRole.PROFESSIONAL,
      emailVerifiedAt: new Date(),
    },
  });

  const oneYearFromNow = new Date();
  oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);

  const pendingProfile = await prisma.professionalProfile.upsert({
    where: { userId: pendingUser.id },
    update: {},
    create: {
      userId: pendingUser.id,
      nif: "245891032",
      phone: "+351 912 345 678",
      addressLine: "Avenida da Liberdade, 110, 3.º Esq.",
      postalCode: "1269-046",
      city: "Lisboa",
      kycProvider: "sandbox_kyc",
      kycExternalId: "kyc_demo_ines_001",
      kycStatus: KycStatus.VERIFIED,
      kycVerifiedAt: new Date(),
      activityType: ActivityType.ENI,
      caeCode: "69101",
      vatRegime: "IVA_23",
      headline: "Advogada dedicada a Direito da Imigração e Nacionalidade",
      bio: "Inscrição ativa na Ordem dos Advogados (Conselho Regional de Lisboa). Acompanhamento digital em todo o país.",
      status: ProfessionalStatus.PENDING,
      verifiedBadge: false,
      submittedAt: new Date(),
      nextRevalidationAt: oneYearFromNow,
    },
  });

  await prisma.professionalCategoryApproval.upsert({
    where: {
      professionalProfileId_categoryGroup: {
        professionalProfileId: pendingProfile.id,
        categoryGroup: ServiceCategoryGroup.B_LEGAL,
      },
    },
    update: {},
    create: {
      professionalProfileId: pendingProfile.id,
      categoryGroup: ServiceCategoryGroup.B_LEGAL,
      regulatoryBody: RegulatoryBody.OA,
      licenseNumber: "58412L",
      licenseIssuedAt: new Date("2019-06-15"),
      licenseExpiresAt: oneYearFromNow,
      insuranceInsurer: "Fidelidade Seguros",
      insurancePolicyNumber: "RC-ADV-2026-99812",
      insuranceExpiresAt: oneYearFromNow,
      status: ProfessionalStatus.PENDING,
    },
  });

  // Registar aceites legais da Dra. Inês
  for (const doc of createdLegalDocs) {
    const hash = crypto.createHash("sha256").update(doc.contentPt).digest("hex");
    await prisma.legalAcceptance.upsert({
      where: {
        userId_legalDocumentVersionId: {
          userId: pendingUser.id,
          legalDocumentVersionId: doc.id,
        },
      },
      update: {},
      create: {
        userId: pendingUser.id,
        legalDocumentVersionId: doc.id,
        ipAddress: "127.0.0.1",
        userAgent: "seed-script",
        contentHash: hash,
      },
    });
  }

  // Profissional Aprovado (Contabilista Certificado - Categoria C)
  const approvedUser = await prisma.user.upsert({
    where: { email: "tiago.ferreira.occ@exemplo.pt" },
    update: {},
    create: {
      email: "tiago.ferreira.occ@exemplo.pt",
      passwordHash: pendingPass,
      fullName: "Tiago Manuel Ferreira",
      role: UserRole.PROFESSIONAL,
      emailVerifiedAt: new Date(),
    },
  });

  const approvedProfile = await prisma.professionalProfile.upsert({
    where: { userId: approvedUser.id },
    update: {},
    create: {
      userId: approvedUser.id,
      nif: "219448720",
      phone: "+351 934 556 789",
      addressLine: "Rua de Santa Catarina, 412, 2.º",
      postalCode: "4000-444",
      city: "Porto",
      kycProvider: "sandbox_kyc",
      kycExternalId: "kyc_demo_tiago_002",
      kycStatus: KycStatus.VERIFIED,
      kycVerifiedAt: new Date(),
      activityType: ActivityType.SOCIEDADE,
      companyName: "Ferreira & Associados Contabilidade, Lda.",
      caeCode: "69200",
      vatRegime: "IVA_23",
      headline: "Contabilista Certificado (OCC) — IRS e Abertura de Atividade",
      bio: "Apoio fiscal e contabilístico para trabalhadores independentes e novos residentes em Portugal.",
      status: ProfessionalStatus.APPROVED,
      verifiedBadge: true,
      submittedAt: new Date(),
      approvedAt: new Date(),
      nextRevalidationAt: oneYearFromNow,
    },
  });

  await prisma.professionalCategoryApproval.upsert({
    where: {
      professionalProfileId_categoryGroup: {
        professionalProfileId: approvedProfile.id,
        categoryGroup: ServiceCategoryGroup.C_ACCOUNTING,
      },
    },
    update: {},
    create: {
      professionalProfileId: approvedProfile.id,
      categoryGroup: ServiceCategoryGroup.C_ACCOUNTING,
      regulatoryBody: RegulatoryBody.OCC,
      licenseNumber: "OCC-91204",
      licenseIssuedAt: new Date("2018-02-10"),
      licenseExpiresAt: oneYearFromNow,
      registryCheckUrl: "https://www.occ.pt/pt-pt/membros",
      registryVerifiedAt: new Date(),
      registryVerifiedById: adminUser.id,
      insuranceInsurer: "Ageas Portugal",
      insurancePolicyNumber: "RC-OCC-2026-44102",
      insuranceExpiresAt: oneYearFromNow,
      status: ProfessionalStatus.APPROVED,
    },
  });

  for (const doc of createdLegalDocs) {
    const hash = crypto.createHash("sha256").update(doc.contentPt).digest("hex");
    await prisma.legalAcceptance.upsert({
      where: {
        userId_legalDocumentVersionId: {
          userId: approvedUser.id,
          legalDocumentVersionId: doc.id,
        },
      },
      update: {},
      create: {
        userId: approvedUser.id,
        legalDocumentVersionId: doc.id,
        ipAddress: "127.0.0.1",
        userAgent: "seed-script",
        contentHash: hash,
      },
    });
  }

  // 4. Solicitações fictícias (uma por área). Só com SEED_DEMO=true: a base é
  //    partilhada com produção, por isso nunca são criadas por omissão.
  if (process.env.SEED_DEMO === "true") {
    const demoRequests = await seedDemoRequests(prisma);
    console.log(`Solicitações de demonstração: ${demoRequests.map((r) => r.code).join(", ")}`);
  }

  console.log("Seed concluído com sucesso!");
  console.log("Contas de demonstração:");
  console.log("  Admin: admin@tratei.pt / AdminTratei2026!");
  console.log("  Profissional Pendente (Cat B): dra.ines.silva@exemplo.pt / ProTratei2026!");
  console.log("  Profissional Aprovado (Cat C): tiago.ferreira.occ@exemplo.pt / ProTratei2026!");
}

main()
  .catch((e) => {
    console.error("Erro no seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
