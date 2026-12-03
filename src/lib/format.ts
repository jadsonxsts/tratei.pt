/**
 * Helpers de formatação para Portugal (EUR, IVA, datas PT).
 */

export function formatCurrencyEUR(cents: number, locale = "pt-PT"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

export function formatDatePT(
  date: Date | string | null | undefined,
  locale = "pt-PT"
): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function formatDateTimePT(
  date: Date | string | null | undefined,
  locale = "pt-PT"
): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function calculatePriceWithVat(
  baseCents: number,
  vatRegime: "IVA_23" | "ISENTO_ART_53"
) {
  const rate = vatRegime === "IVA_23" ? 0.23 : 0;
  const vatCents = Math.round(baseCents * rate);
  return {
    baseCents,
    vatRate: rate,
    vatCents,
    totalCents: baseCents + vatCents,
    vatLabel:
      vatRegime === "IVA_23"
        ? "Inclui IVA à taxa legal de 23%"
        : "Isento de IVA ao abrigo do art.º 53.º do CIVA",
  };
}
