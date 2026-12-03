import { ptPT } from "./pt-PT";

export type SupportedLocale = "pt-PT" | "en";

export function getDictionary(locale: SupportedLocale = "pt-PT") {
  // MVP: interface em Português de Portugal (estrutura pronta para EN depois)
  void locale;
  return ptPT;
}
