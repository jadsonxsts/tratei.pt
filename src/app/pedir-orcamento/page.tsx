import { permanentRedirect } from "next/navigation";
import { quoteHref } from "@/lib/quote-link";

/**
 * O pedido de orçamento passou a existir só na homepage. Esta rota mantém os
 * links antigos a funcionar (inclui ?service= e ?area=).
 */
export default async function PedirOrcamentoRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  permanentRedirect(quoteHref({ service: one(params.service), area: one(params.area) }));
}
