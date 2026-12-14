import crypto from "crypto";
import {
  CountryCode,
  PrismaClient,
  ProfessionalStatus,
  RequestStatus,
  ServiceCategoryGroup,
  UserRole,
} from "@prisma/client";
import bcrypt from "bcryptjs";

/**
 * Solicitações FICTÍCIAS de demonstração — uma por área de serviço.
 * Identificáveis pelo código TR9000xx e por clientes com email @exemplo.pt.
 * Idempotente: pode correr várias vezes (upsert pelo trackingCode).
 */
const DEMO_REQUESTS = [
  {
    trackingCode: "TR900001",
    area: "Jurídico & Imigração",
    serviceSlug: "nacionalidade-portuguesa",
    country: CountryCode.PT,
    client: { email: "mariana.costa.demo@exemplo.pt", fullName: "Mariana Costa (Demo)" },
    title: "Nacionalidade portuguesa por neto de português",
    description:
      "O meu avô nasceu em Viseu em 1938. Tenho a certidão de nascimento dele e a minha documentação brasileira. Preciso de análise dos documentos e acompanhamento do pedido de nacionalidade junto da Conservatória.",
    urgency: "ESTE_MES",
    budgetCents: 60000,
  },
  {
    trackingCode: "TR900002",
    area: "Contabilidade & Fiscal",
    serviceSlug: "abertura-de-atividade",
    country: CountryCode.PT,
    client: { email: "rafael.oliveira.demo@exemplo.pt", fullName: "Rafael Oliveira (Demo)" },
    title: "Abrir atividade como designer freelancer",
    description:
      "Mudei-me para Lisboa e vou trabalhar como designer gráfico para clientes de vários países. Preciso de abrir atividade nas Finanças, escolher o CAE certo e perceber o regime de IVA e Segurança Social.",
    urgency: "ESTA_SEMANA",
    budgetCents: 20000,
  },
  {
    trackingCode: "TR900003",
    area: "Assessoria Académica",
    serviceSlug: "reconhecimento-diplomas",
    country: CountryCode.PT,
    client: { email: "lucas.pereira.demo@exemplo.pt", fullName: "Lucas Pereira (Demo)" },
    title: "Reconhecimento de licenciatura brasileira para mestrado",
    description:
      "Sou licenciado em Administração no Brasil (2021) e quero candidatar-me a um mestrado no Porto. Preciso de ajuda a preparar o pedido de reconhecimento do diploma e a lista de documentos para a candidatura.",
    urgency: "ESTE_MES",
    budgetCents: 15000,
  },
  {
    trackingCode: "TR900004",
    area: "Documentação & Cidadania",
    serviceSlug: "pesquisa-genealogica",
    country: CountryCode.PT,
    client: { email: "beatriz.almeida.demo@exemplo.pt", fullName: "Beatriz Almeida (Demo)" },
    title: "Localizar certidão de nascimento do bisavô no Porto",
    description:
      "Procuro a certidão de nascimento do meu bisavô, nascido por volta de 1905 numa freguesia do distrito do Porto. Tenho o nome dos pais dele e a data aproximada.",
    urgency: "FLEXIVEL",
    budgetCents: 12000,
  },
  {
    trackingCode: "TR900005",
    area: "Carreira & Idiomas",
    serviceSlug: "curriculo-europeu",
    country: CountryCode.ES,
    client: { email: "camila.rocha.demo@exemplo.pt", fullName: "Camila Rocha (Demo)" },
    title: "Currículo Europass para enfermagem em Portugal",
    description:
      "Sou enfermeira com 6 anos de experiência e quero candidatar-me a hospitais em Madrid. Preciso de um currículo Europass e de uma carta de apresentação adaptados ao mercado espanhol.",
    urgency: "ESTA_SEMANA",
    budgetCents: 8000,
  },
] as const;

export async function seedDemoRequests(prisma: PrismaClient) {
  const results: { code: string; area: string; id: string }[] = [];

  for (const demo of DEMO_REQUESTS) {
    const service = await prisma.serviceCatalogItem.findUnique({
      where: { slug: demo.serviceSlug },
    });
    if (!service) {
      console.warn(`Serviço ${demo.serviceSlug} não existe — ${demo.trackingCode} ignorado.`);
      continue;
    }

    const client = await prisma.user.upsert({
      where: { email: demo.client.email },
      update: {},
      create: {
        email: demo.client.email,
        fullName: demo.client.fullName,
        role: UserRole.CLIENT,
        // Conta fictícia sem palavra-passe utilizável
        passwordHash: await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10),
      },
    });

    const data = {
      clientUserId: client.id,
      serviceItemId: service.id,
      country: demo.country,
      categoryGroup: service.categoryGroup,
      title: demo.title,
      description: demo.description,
      urgency: demo.urgency,
      budgetCents: demo.budgetCents,
    };

    const request = await prisma.serviceRequest.upsert({
      where: { trackingCode: demo.trackingCode },
      update: data,
      create: {
        ...data,
        trackingCode: demo.trackingCode,
        trackingToken: crypto.randomBytes(16).toString("hex"),
        status: RequestStatus.OPEN,
      },
    });

    results.push({ code: demo.trackingCode, area: demo.area, id: request.id });
  }

  // Proposta fictícia do contabilista aprovado no pedido fiscal, para a
  // vista do cliente mostrar uma proposta real.
  const fiscal = results.find((r) => r.code === "TR900002");
  const accountant = await prisma.professionalProfile.findFirst({
    where: {
      status: ProfessionalStatus.APPROVED,
      categoryApprovals: {
        some: {
          categoryGroup: ServiceCategoryGroup.C_ACCOUNTING,
          status: ProfessionalStatus.APPROVED,
        },
      },
    },
  });
  if (fiscal && accountant) {
    const proposal = {
      priceCents: 12000,
      vatRate: 0.23,
      totalWithVatCents: 14760,
      deliveryDays: 2,
      scopeDescription:
        "Abertura de atividade no Portal das Finanças com CAE adequado, enquadramento em IVA (isenção art.º 53.º ou regime normal) e Segurança Social, e uma sessão de 30 minutos para esclarecer obrigações do primeiro ano.",
    };
    await prisma.proposal.upsert({
      where: {
        serviceRequestId_professionalProfileId: {
          serviceRequestId: fiscal.id,
          professionalProfileId: accountant.id,
        },
      },
      update: proposal,
      create: {
        ...proposal,
        serviceRequestId: fiscal.id,
        professionalProfileId: accountant.id,
      },
    });
  }

  return results;
}
