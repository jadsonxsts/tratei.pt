/**
 * Normaliza um número de WhatsApp para o formato internacional (+351912345678).
 * Aceita espaços, traços, parênteses e o prefixo 00. Sem indicativo, assume
 * Portugal para telemóveis 9XXXXXXXX e Espanha para 6XXXXXXXX / 7XXXXXXXX.
 * Devolve null se não for um número válido.
 */
export function normalizeWhatsapp(input: string): string | null {
  let v = input.trim().replace(/[\s.\-()/]/g, "");
  if (v.startsWith("00")) v = `+${v.slice(2)}`;

  if (!v.startsWith("+")) {
    if (/^9\d{8}$/.test(v)) v = `+351${v}`;
    else if (/^[67]\d{8}$/.test(v)) v = `+34${v}`;
    else return null;
  }

  return /^\+[1-9]\d{7,14}$/.test(v) ? v : null;
}
