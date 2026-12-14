/**
 * Link para o único formulário de pedido de orçamento (na homepage).
 * - service: slug do catálogo (abre já nos detalhes)
 * - area: id da área (pré-seleciona o serviço principal da área)
 */
export function quoteHref(opts: { service?: string; area?: string } = {}): string {
  const params = new URLSearchParams();
  if (opts.service) params.set("service", opts.service);
  if (opts.area) params.set("area", opts.area);
  const qs = params.toString();
  return `/${qs ? `?${qs}` : ""}#pedir-orcamento`;
}
