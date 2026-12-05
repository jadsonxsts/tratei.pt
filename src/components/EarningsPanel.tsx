"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Hourglass, Wallet, Banknote } from "lucide-react";
import { formatCurrencyEUR, formatDatePT } from "@/lib/format";

type Stage = "IN_PROGRESS" | "AWAITING_CONFIRMATION" | "HOLDING" | "AVAILABLE" | "PAID_OUT";

interface Row {
  orderId: string;
  serviceRequestId: string;
  trackingCode: string | null;
  title: string;
  clientName: string;
  amountCents: number;
  platformFeeCents: number;
  professionalNetCents: number;
  confirmedAt: string | null;
  payoutDueAt: string | null;
  payoutAt: string | null;
  stage: Stage;
}

interface EarningsResponse {
  holdDays: number;
  totals: { inProgressCents: number; holdingCents: number; availableCents: number; paidOutCents: number };
  rows: Row[];
}

const STAGE_LABEL: Record<Stage, { label: string; cls: string }> = {
  IN_PROGRESS: { label: "Em execução", cls: "bg-sky-50 text-sky-800 border-sky-200" },
  AWAITING_CONFIRMATION: { label: "Entregue · aguarda confirmação", cls: "bg-amber-50 text-amber-900 border-amber-200" },
  HOLDING: { label: "Em retenção", cls: "bg-violet-50 text-violet-800 border-violet-200" },
  AVAILABLE: { label: "Disponível para repasse", cls: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  PAID_OUT: { label: "Repassado", cls: "bg-slate-100 text-slate-600 border-slate-200" },
};

function Countdown({ until, now, holdDays }: { until: string; now: number; holdDays: number }) {
  const end = new Date(until).getTime();
  const left = Math.max(0, end - now);
  const total = holdDays * 24 * 60 * 60 * 1000;
  const pct = Math.min(100, Math.max(0, ((total - left) / total) * 100));
  const d = Math.floor(left / 86_400_000);
  const h = Math.floor((left % 86_400_000) / 3_600_000);
  const m = Math.floor((left % 3_600_000) / 60_000);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-semibold text-violet-800 flex items-center gap-1">
          <Hourglass className="w-3 h-3" />
          {left > 0 ? `Faltam ${d}d ${h}h ${m}m` : "Prazo concluído"}
        </span>
        <span className="text-slate-500">libertado a {formatDatePT(until)}</span>
      </div>
      <div className="h-1.5 rounded-full bg-violet-100 overflow-hidden">
        <div className="h-full rounded-full bg-violet-500 transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Ganhos do profissional: valores dos trabalhos aceites/entregues e contador de 15 dias. */
export function EarningsPanel() {
  const [data, setData] = useState<EarningsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    fetch("/api/professionals/me/earnings", { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Erro ao carregar ganhos.");
        setData(j);
      })
      .catch((e) => setError(e.message));
    const iv = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(iv);
  }, []);

  if (error) return <div className="p-4 text-sm text-rose-700">{error}</div>;
  if (!data) return <div className="p-4 text-sm text-slate-500">A carregar ganhos...</div>;

  const cards = [
    { label: "Em execução", value: data.totals.inProgressCents, icon: Clock, color: "#0284C7", hint: "Pagos pelo cliente, a aguardar entrega/confirmação" },
    { label: `Em retenção (${data.holdDays} dias)`, value: data.totals.holdingCents, icon: Hourglass, color: "#7C3AED", hint: "Entrega confirmada, contador a correr" },
    { label: "Disponível para repasse", value: data.totals.availableCents, icon: Wallet, color: "#0E7C66", hint: "O Tratei transfere para a sua conta" },
    { label: "Já repassado", value: data.totals.paidOutCents, icon: Banknote, color: "#475569", hint: "Total recebido" },
  ];

  return (
    <div className="bg-white rounded-3xl border border-[#E6E4DD] p-6 space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Os meus ganhos</h2>
        <p className="text-xs text-slate-500">
          Valores líquidos (já sem a comissão do Tratei). O repasse é feito {data.holdDays} dias depois de o
          cliente confirmar a entrega.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-[#E6E4DD] p-4 space-y-1">
            <c.icon className="w-5 h-5" style={{ color: c.color }} />
            <p className="text-[11px] font-semibold text-slate-500">{c.label}</p>
            <p className="text-xl font-bold text-slate-900">{formatCurrencyEUR(c.value)}</p>
            <p className="text-[10px] text-slate-400 leading-snug">{c.hint}</p>
          </div>
        ))}
      </div>

      {data.rows.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-4">
          Ainda não tem trabalhos pagos. Quando um cliente aceitar e pagar uma proposta, aparece aqui.
        </p>
      ) : (
        <div className="space-y-2.5">
          {data.rows.map((r) => {
            const st = STAGE_LABEL[r.stage];
            return (
              <Link
                key={r.orderId}
                href={`/solicitacoes/${r.serviceRequestId}`}
                className="block rounded-2xl border border-[#E6E4DD] p-4 hover:border-[#0F4C5C]/40 transition-colors space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate">{r.title}</p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {r.trackingCode} · {r.clientName}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#0F4C5C]">{formatCurrencyEUR(r.professionalNetCents)}</p>
                    <p className="text-[10px] text-slate-400">
                      de {formatCurrencyEUR(r.amountCents)} · comissão {formatCurrencyEUR(r.platformFeeCents)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${st.cls}`}>{st.label}</span>
                  {r.stage === "PAID_OUT" && r.payoutAt && (
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-[#0E7C66]" /> em {formatDatePT(r.payoutAt)}
                    </span>
                  )}
                </div>
                {r.stage === "HOLDING" && r.payoutDueAt && (
                  <Countdown until={r.payoutDueAt} now={now} holdDays={data.holdDays} />
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
