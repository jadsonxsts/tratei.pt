import { formatCurrencyEUR, formatDatePT } from "./format";
import { getAppUrl, type EmailMessage } from "./email";

/**
 * Modelos dos emails transacionais. Todo o texto vindo de utilizadores é
 * escapado antes de entrar no HTML.
 */

const BRAND = "#0F4C5C";
const ACCENT = "#D96B43";

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function truncate(value: string, max: number): string {
  const v = value.trim();
  return v.length > max ? `${v.slice(0, max - 1).trimEnd()}…` : v;
}

function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName;
}

const URGENCY_LABELS: Record<string, string> = {
  URGENTE: "Urgente",
  ESTA_SEMANA: "Esta semana",
  ESTE_MES: "Este mês",
  FLEXIVEL: "Flexível",
};

type Row = [label: string, value: string];

function rowsHtml(rows: Row[]): string {
  return rows
    .map(
      ([label, value]) => `
      <tr>
        <td style="padding:8px 0;color:#64748b;font-size:13px;width:140px;vertical-align:top;">${esc(label)}</td>
        <td style="padding:8px 0;color:#0f172a;font-size:14px;font-weight:600;">${esc(value)}</td>
      </tr>`
    )
    .join("");
}

function layout(params: {
  preheader: string;
  heading: string;
  intro: string;
  rows?: Row[];
  quote?: string;
  cta: { label: string; url: string };
  footnote?: string;
}): string {
  const { preheader, heading, intro, rows, quote, cta, footnote } = params;
  return `<!doctype html>
<html lang="pt-PT">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(heading)}</title></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
        <tr><td style="padding:24px 32px;border-bottom:1px solid #e2e8f0;">
          <span style="display:inline-block;width:28px;height:28px;border-radius:8px;background:${BRAND};vertical-align:middle;"></span>
          <span style="font-size:20px;font-weight:800;color:#0f172a;vertical-align:middle;margin-left:8px;letter-spacing:-0.5px;">tratei<span style="color:#0E7C66;font-weight:600;">.pt</span></span>
        </td></tr>
        <tr><td style="padding:32px;">
          <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#0f172a;">${esc(heading)}</h1>
          <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#334155;">${intro}</p>
          ${rows && rows.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;margin:0 0 20px;">${rowsHtml(rows)}</table>` : ""}
          ${quote ? `<div style="margin:0 0 24px;padding:14px 16px;background:#f8fafc;border-left:3px solid ${ACCENT};border-radius:6px;font-size:14px;line-height:1.6;color:#334155;white-space:pre-line;">${esc(quote)}</div>` : ""}
          <a href="${esc(cta.url)}" style="display:inline-block;background:${BRAND};color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:13px 22px;border-radius:10px;">${esc(cta.label)}</a>
          ${footnote ? `<p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#64748b;">${footnote}</p>` : ""}
        </td></tr>
        <tr><td style="padding:20px 32px;background:#f8fafc;font-size:12px;line-height:1.6;color:#94a3b8;">
          Recebeu este email porque tem atividade na Tratei.pt. Por segurança, nunca partilhe contactos nem faça pagamentos fora da plataforma.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function textVersion(lines: (string | undefined | false)[]): string {
  return lines.filter((l): l is string => typeof l === "string").join("\n") + "\n\n— Tratei.pt";
}

/** Link pessoal do cliente; sem código/token (pedidos antigos) usa a página com login. */
function clientLink(requestId: string, trackingCode: string | null, trackingToken: string | null) {
  if (!trackingCode || !trackingToken) {
    return `${getAppUrl()}/solicitacoes/${encodeURIComponent(requestId)}`;
  }
  return `${getAppUrl()}/acompanhar?codigo=${encodeURIComponent(trackingCode)}&token=${encodeURIComponent(trackingToken)}`;
}

/* ------------------------------------------------------------------ */
/* 1. Cliente: confirmação do pedido de orçamento                       */
/* ------------------------------------------------------------------ */

export function requestConfirmationEmail(p: {
  to: string;
  clientName: string;
  requestId: string;
  trackingCode: string | null;
  trackingToken: string | null;
  serviceName: string;
  title: string;
  description: string;
  urgency?: string | null;
  desiredDeadlineAt?: Date | null;
  budgetCents?: number | null;
}): EmailMessage {
  const url = clientLink(p.requestId, p.trackingCode, p.trackingToken);
  const code = p.trackingCode ?? "—";
  const rows: Row[] = [
    ["Código", code],
    ["Serviço", p.serviceName],
    ["Título", p.title],
  ];
  if (p.urgency) rows.push(["Urgência", URGENCY_LABELS[p.urgency] ?? p.urgency]);
  if (p.desiredDeadlineAt) rows.push(["Prazo desejado", formatDatePT(p.desiredDeadlineAt)]);
  if (p.budgetCents) rows.push(["Orçamento indicativo", formatCurrencyEUR(p.budgetCents)]);

  const subject = `Pedido ${code} recebido: ${truncate(p.title, 60)}`;
  return {
    to: p.to,
    subject,
    idempotencyKey: `request-confirmation/${p.requestId}`,
    html: layout({
      preheader: `Guarde o código ${code} para acompanhar as propostas.`,
      heading: "Recebemos o seu pedido de orçamento",
      intro: `Olá ${esc(firstName(p.clientName))}, o seu pedido já foi enviado aos profissionais verificados desta área. Vai receber um email sempre que chegar uma nova proposta.`,
      rows,
      quote: truncate(p.description, 600),
      cta: { label: "Acompanhar o pedido", url },
      footnote: `Guarde o código <strong>${esc(code)}</strong>. Este link é pessoal: não o partilhe, porque dá acesso ao seu pedido e às propostas.`,
    }),
    text: textVersion([
      `Olá ${firstName(p.clientName)},`,
      "",
      "Recebemos o seu pedido de orçamento.",
      ...rows.map(([l, v]) => `${l}: ${v}`),
      "",
      `Acompanhe aqui: ${url}`,
      "Este link é pessoal: não o partilhe.",
    ]),
  };
}

/* ------------------------------------------------------------------ */
/* 2. Profissional: nova solicitação de orçamento na sua área           */
/* ------------------------------------------------------------------ */

export function newRequestForProfessionalEmail(p: {
  to: string;
  professionalName: string;
  requestId: string;
  trackingCode: string | null;
  serviceName: string;
  title: string;
  description: string;
  urgency?: string | null;
  desiredDeadlineAt?: Date | null;
  budgetCents?: number | null;
}): EmailMessage {
  const url = `${getAppUrl()}/solicitacoes/${encodeURIComponent(p.requestId)}`;
  const code = p.trackingCode ?? "—";
  const rows: Row[] = [
    ["Código", code],
    ["Serviço", p.serviceName],
  ];
  if (p.urgency) rows.push(["Urgência", URGENCY_LABELS[p.urgency] ?? p.urgency]);
  if (p.desiredDeadlineAt) rows.push(["Prazo desejado", formatDatePT(p.desiredDeadlineAt)]);
  if (p.budgetCents) rows.push(["Orçamento indicativo", formatCurrencyEUR(p.budgetCents)]);

  return {
    to: p.to,
    subject: `Nova solicitação de orçamento: ${truncate(p.title, 60)}`,
    html: layout({
      preheader: `${p.serviceName}: envie a sua proposta.`,
      heading: "Chegou uma nova solicitação de orçamento",
      intro: `Olá ${esc(firstName(p.professionalName))}, um cliente pediu um orçamento numa área em que está aprovado. Quem responde primeiro costuma ter mais hipóteses.`,
      rows: [["Título", p.title], ...rows],
      quote: truncate(p.description, 600),
      cta: { label: "Ver e enviar proposta", url },
      footnote: "Os contactos do cliente só ficam disponíveis depois do pagamento na plataforma.",
    }),
    text: textVersion([
      `Olá ${firstName(p.professionalName)},`,
      "",
      "Chegou uma nova solicitação de orçamento na sua área.",
      `Título: ${p.title}`,
      ...rows.map(([l, v]) => `${l}: ${v}`),
      "",
      truncate(p.description, 600),
      "",
      `Ver e enviar proposta: ${url}`,
    ]),
  };
}

/* ------------------------------------------------------------------ */
/* 2b. Admin: nova solicitação na plataforma                            */
/* ------------------------------------------------------------------ */

export function newRequestForAdminEmail(p: {
  to: string;
  adminName: string;
  requestId: string;
  trackingCode: string | null;
  areaName: string;
  serviceName: string;
  title: string;
  description: string;
  clientName: string;
  clientEmail: string;
  clientWhatsapp: string | null;
  urgency?: string | null;
  desiredDeadlineAt?: Date | null;
  budgetCents?: number | null;
  moderationFlagged: boolean;
  moderationNotes?: string | null;
  professionalsNotified: number;
}): EmailMessage {
  const url = `${getAppUrl()}/admin`;
  const code = p.trackingCode ?? "—";
  const rows: Row[] = [
    ["Código", code],
    ["Área", p.areaName],
    ["Serviço", p.serviceName],
    ["Cliente", p.clientName],
    ["Email", p.clientEmail],
  ];
  if (p.clientWhatsapp) rows.push(["WhatsApp", p.clientWhatsapp]);
  if (p.urgency) rows.push(["Urgência", URGENCY_LABELS[p.urgency] ?? p.urgency]);
  if (p.desiredDeadlineAt) rows.push(["Prazo desejado", formatDatePT(p.desiredDeadlineAt)]);
  if (p.budgetCents) rows.push(["Orçamento indicativo", formatCurrencyEUR(p.budgetCents)]);
  rows.push([
    "Profissionais avisados",
    p.moderationFlagged ? "Nenhum (retido pela moderação)" : String(p.professionalsNotified),
  ]);

  const flagNote = p.moderationFlagged
    ? `<strong style="color:#b91c1c;">Atenção: este pedido foi sinalizado pela moderação</strong>${
        p.moderationNotes ? ` (${esc(p.moderationNotes)})` : ""
      } e não foi enviado aos profissionais. Reveja-o no painel.`
    : "Os contactos do cliente são privados: não os partilhe com profissionais antes do pagamento.";

  return {
    to: p.to,
    subject: `${p.moderationFlagged ? "[Moderação] " : ""}Nova solicitação ${code}: ${truncate(p.title, 50)}`,
    idempotencyKey: `admin-new-request/${p.requestId}/${p.to}`,
    html: layout({
      preheader: `${p.areaName} · ${p.serviceName} · ${p.clientName}`,
      heading: "Nova solicitação na plataforma",
      intro: `Olá ${esc(firstName(p.adminName))}, entrou um novo pedido de orçamento no Tratei.pt.`,
      rows: [["Título", p.title], ...rows],
      quote: truncate(p.description, 800),
      cta: { label: "Abrir o painel de administração", url },
      footnote: flagNote,
    }),
    text: textVersion([
      `Olá ${firstName(p.adminName)},`,
      "",
      p.moderationFlagged
        ? "Entrou um novo pedido SINALIZADO PELA MODERAÇÃO (não foi enviado aos profissionais)."
        : "Entrou um novo pedido de orçamento no Tratei.pt.",
      `Título: ${p.title}`,
      ...rows.map(([l, v]) => `${l}: ${v}`),
      "",
      truncate(p.description, 800),
      "",
      `Painel de administração: ${url}`,
    ]),
  };
}

/* ------------------------------------------------------------------ */
/* 3. Cliente: recebeu uma proposta                                     */
/* ------------------------------------------------------------------ */

export function proposalReceivedEmail(p: {
  to: string;
  clientName: string;
  proposalId: string;
  requestId: string;
  trackingCode: string | null;
  trackingToken: string | null;
  requestTitle: string;
  professionalName: string;
  totalWithVatCents: number;
  vatRate: number;
  deliveryDays: number;
  scopeDescription: string;
}): EmailMessage {
  const url = clientLink(p.requestId, p.trackingCode, p.trackingToken);
  const code = p.trackingCode ?? "—";
  const rows: Row[] = [
    ["Pedido", `${code} · ${p.requestTitle}`],
    ["Profissional", firstName(p.professionalName)],
    ["Valor total", `${formatCurrencyEUR(p.totalWithVatCents)}${p.vatRate > 0 ? " (com IVA)" : " (isento de IVA)"}`],
    ["Prazo de entrega", `${p.deliveryDays} ${p.deliveryDays === 1 ? "dia" : "dias"}`],
  ];

  return {
    to: p.to,
    subject: `Nova proposta para o seu pedido ${code}`,
    idempotencyKey: `proposal-received/${p.proposalId}`,
    html: layout({
      preheader: `${formatCurrencyEUR(p.totalWithVatCents)} · entrega em ${p.deliveryDays} dias`,
      heading: "Recebeu uma nova proposta",
      intro: `Olá ${esc(firstName(p.clientName))}, um profissional verificado enviou uma proposta para o seu pedido.`,
      rows,
      quote: truncate(p.scopeDescription, 800),
      cta: { label: "Ver e comparar propostas", url },
      footnote: "Pode receber mais propostas. Só paga depois de aceitar uma, e o valor fica retido na plataforma até à entrega.",
    }),
    text: textVersion([
      `Olá ${firstName(p.clientName)},`,
      "",
      "Recebeu uma nova proposta.",
      ...rows.map(([l, v]) => `${l}: ${v}`),
      "",
      truncate(p.scopeDescription, 800),
      "",
      `Ver e comparar propostas: ${url}`,
    ]),
  };
}

/* ------------------------------------------------------------------ */
/* 4. Profissional: a sua proposta foi aceite                           */
/* ------------------------------------------------------------------ */

export function proposalAcceptedEmail(p: {
  to: string;
  professionalName: string;
  orderId: string;
  requestId: string;
  trackingCode: string | null;
  requestTitle: string;
  clientName: string;
  totalWithVatCents: number;
  professionalNetCents: number;
  deliveryDays: number;
}): EmailMessage {
  const url = `${getAppUrl()}/solicitacoes/${encodeURIComponent(p.requestId)}`;
  const code = p.trackingCode ?? "—";
  const rows: Row[] = [
    ["Pedido", `${code} · ${p.requestTitle}`],
    ["Cliente", firstName(p.clientName)],
    ["Valor da proposta", formatCurrencyEUR(p.totalWithVatCents)],
    ["Valor a receber", formatCurrencyEUR(p.professionalNetCents)],
    ["Prazo de entrega", `${p.deliveryDays} ${p.deliveryDays === 1 ? "dia" : "dias"}`],
  ];

  return {
    to: p.to,
    subject: `Proposta aceite: ${truncate(p.requestTitle, 60)}`,
    idempotencyKey: `proposal-accepted/${p.orderId}`,
    html: layout({
      preheader: `O cliente aceitou a sua proposta para o pedido ${code}.`,
      heading: "A sua proposta foi aceite 🎉",
      intro: `Olá ${esc(firstName(p.professionalName))}, o cliente aceitou a sua proposta. O chat já está aberto para combinarem os detalhes.`,
      rows,
      cta: { label: "Abrir o pedido e o chat", url },
      footnote:
        "Aguarde a confirmação do pagamento antes de começar: o estado do pagamento aparece no pedido. O repasse é feito 15 dias depois de o cliente confirmar a entrega.",
    }),
    text: textVersion([
      `Olá ${firstName(p.professionalName)},`,
      "",
      "O cliente aceitou a sua proposta.",
      ...rows.map(([l, v]) => `${l}: ${v}`),
      "",
      `Abrir o pedido e o chat: ${url}`,
      "Aguarde a confirmação do pagamento antes de começar.",
    ]),
  };
}
