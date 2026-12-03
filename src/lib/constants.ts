import type { RegulatoryBody } from "@prisma/client";

/**
 * Links oficiais dos registos públicos portugueses para verificação manual pelo Admin.
 */
export const PUBLIC_REGISTRY_URLS: Record<
  RegulatoryBody,
  { name: string; url: string }
> = {
  OA: {
    name: "Ordem dos Advogados — Pesquisa de Advogados",
    url: "https://portal.oa.pt/advogados/pesquisa-de-advogados/",
  },
  OSAE: {
    name: "OSAE — Pesquisa de Solicitadores",
    url: "https://osae.pt/pt/pesquisas/solicitadores/1/1/1/1",
  },
  OCC: {
    name: "Ordem dos Contabilistas Certificados — Membros",
    url: "https://www.occ.pt/pt-pt/membros",
  },
};
