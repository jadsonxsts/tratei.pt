/**
 * Cliente mínimo da API EuPago (https://docs.eupago.pt).
 * - MB WAY e cartão: header `Authorization: ApiKey <chave>` (REST v1.02)
 * - Multibanco: chave no corpo (`chave`), endpoint rest_api
 * Sandbox por omissão; EUPAGO_ENV=production usa clientes.eupago.pt.
 */

export class EupagoError extends Error {
  constructor(message: string, public code?: string | number) {
    super(message);
  }
}

function host() {
  return process.env.EUPAGO_ENV === "production"
    ? "https://clientes.eupago.pt"
    : "https://sandbox.eupago.pt";
}

export function getEupagoApiKey(): string | null {
  const key = process.env.EUPAGO_API_KEY?.trim();
  return key ? key : null;
}

/** Simulação local de pagamentos (nunca em produção). */
export function isPaymentSimulationEnabled() {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.EUPAGO_SIMULATION === "true"
  );
}

async function post<T>(url: string, body: unknown, headers: Record<string, string> = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: "no-store",
    });
    const text = await res.text();
    let json: Record<string, unknown> = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      throw new EupagoError(`Resposta inválida da EuPago (HTTP ${res.status}).`);
    }
    if (!res.ok) {
      throw new EupagoError(
        String(json.text ?? json.resposta ?? `Erro HTTP ${res.status} na EuPago.`),
        (json.code as string) ?? res.status
      );
    }
    return json as T;
  } catch (e) {
    if (e instanceof EupagoError) throw e;
    if ((e as Error).name === "AbortError") {
      throw new EupagoError("A EuPago não respondeu a tempo. Tente novamente.");
    }
    throw new EupagoError("Não foi possível contactar a EuPago.");
  } finally {
    clearTimeout(timeout);
  }
}

const euros = (cents: number) => Math.round(cents) / 100;

export async function createMbwayPayment(params: {
  apiKey: string;
  identifier: string;
  amountCents: number;
  phone: string; // 9 dígitos
  customerName?: string;
  customerEmail?: string;
}) {
  const json = await post<{ transactionStatus: string; transactionID?: string; reference?: string; text?: string }>(
    `${host()}/api/v1.02/mbway/create`,
    {
      payment: {
        identifier: params.identifier,
        amount: { value: euros(params.amountCents), currency: "EUR" },
        customerPhone: params.phone,
        countryCode: "+351",
      },
      customer: {
        notify: Boolean(params.customerEmail),
        name: params.customerName,
        email: params.customerEmail,
      },
    },
    { Authorization: `ApiKey ${params.apiKey}` }
  );
  if (json.transactionStatus !== "Success") {
    throw new EupagoError(json.text ?? "Pagamento MB WAY rejeitado pela EuPago.");
  }
  return { transactionId: json.transactionID ?? null, reference: json.reference ?? null };
}

export async function createMultibancoReference(params: {
  apiKey: string;
  identifier: string;
  amountCents: number;
  expiresOn: Date;
}) {
  const ymd = (d: Date) => d.toISOString().slice(0, 10);
  const json = await post<{
    sucesso: boolean;
    estado: number;
    resposta?: string;
    referencia?: string;
    entidade?: string;
    data_fim?: string;
  }>(`${host()}/clientes/rest_api/multibanco/create`, {
    chave: params.apiKey,
    valor: euros(params.amountCents),
    id: params.identifier,
    data_inicio: ymd(new Date()),
    data_fim: ymd(params.expiresOn),
    per_dup: 0,
  });
  if (!json.sucesso || json.estado !== 0 || !json.referencia || !json.entidade) {
    throw new EupagoError(json.resposta ?? "Não foi possível gerar a referência Multibanco.", json.estado);
  }
  return { entity: json.entidade, reference: json.referencia, expiresOn: json.data_fim ?? ymd(params.expiresOn) };
}

export async function createCardPayment(params: {
  apiKey: string;
  identifier: string;
  amountCents: number;
  customerEmail: string;
  successUrl: string;
  failUrl: string;
  backUrl: string;
}) {
  const json = await post<{
    transactionStatus: string;
    transactionID?: string;
    reference?: string;
    redirectUrl?: string;
    text?: string;
  }>(
    `${host()}/api/v1.02/creditcard/create`,
    {
      payment: {
        identifier: params.identifier,
        amount: { value: euros(params.amountCents), currency: "EUR" },
        successUrl: params.successUrl,
        failUrl: params.failUrl,
        backUrl: params.backUrl,
        lang: "PT",
        minutesFormUp: 60,
      },
      customer: { notify: true, email: params.customerEmail },
    },
    { Authorization: `ApiKey ${params.apiKey}` }
  );
  if (json.transactionStatus !== "Success" || !json.redirectUrl) {
    throw new EupagoError(json.text ?? "Pagamento com cartão rejeitado pela EuPago.");
  }
  return {
    transactionId: json.transactionID ?? null,
    reference: json.reference ?? null,
    redirectUrl: json.redirectUrl,
  };
}

/**
 * EuroPix: o pagador (no Brasil) recebe o pedido de pagamento na app do banco.
 * A EuPago exige nome, CPF (vat) e telemóvel com indicativo +55.
 */
export async function createPixPayment(params: {
  apiKey: string;
  identifier: string;
  amountCents: number;
  customerName: string;
  customerEmail?: string;
  cpf: string; // 11 dígitos
  phone: string; // DDD + número, 10–11 dígitos
}) {
  const json = await post<{ transactionStatus: string; transactionID?: string; reference?: string; text?: string }>(
    `${host()}/api/v1.02/pix/create`,
    {
      payment: {
        identifier: params.identifier,
        amount: { value: euros(params.amountCents), currency: "EUR" },
      },
      customer: {
        name: params.customerName,
        vat: Number(params.cpf),
        email: params.customerEmail,
        countryCode: "+55",
        phoneNumber: params.phone,
        notify: true,
      },
    },
    { Authorization: `ApiKey ${params.apiKey}` }
  );
  if (json.transactionStatus !== "Success") {
    throw new EupagoError(json.text ?? "Pagamento PIX rejeitado pela EuPago.");
  }
  return { transactionId: json.transactionID ?? null, reference: json.reference ?? null };
}

/** Limites documentados pela EuPago. */
export const EUPAGO_LIMITS = {
  MBWAY: { min: 1, max: 99_999_00 },
  MULTIBANCO: { min: 1_00, max: 99_999_00 },
  CREDIT_CARD: { min: 1, max: 3_999_00 },
  PIX: { min: 1, max: 99_999_00 },
} as const;
