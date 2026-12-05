"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Banknote, CheckCircle2, Hourglass, Loader2 } from "lucide-react";
import { formatCurrencyEUR, formatDatePT, formatDateTimePT } from "@/lib/format";

type Stage = "AWAITING_PAYMENT" | "IN_PROGRESS" | "AWAITING_CONFIRMATION" | "HOLDING" | "AVAILABLE" | "PAID_OUT";

interface Row {
  orderId: string;
  trackingCode: string | null;
  title: string;
  clientName: string;
  professionalName: string;
  professionalEmail: string;
  amountCents: number;
  platformFeeCents: number;
  professionalNetCents: number;
  paidAt: string | null;
  confirmedAt: string | null;
  payoutDueAt: string | null;
  payoutAt: string | null;
  payoutReference: string | null;
  stage: Stage;
}

const STAGES: { key: Stage | "ALL"; label: string }[] = [
  { key: "AVAILABLE", label: "A repassar" },
  { key: "HOLDING", label: "Em retenção" },
  { key: "AWAITING_CONFIRMATION", label: "Aguarda confirmação" },
  { key: "IN_PROGRESS", label: "Em execução" },
  { key: "AWAITING_PAYMENT", label: "Aguarda pagamento" },
  { key: "PAID_OUT", label: "Repassados" },
  { key: "ALL", label: "Todos" },
];

/** Repasses manuais aos profissionais, 15 dias após a confirmação da entrega. */
export function AdminPayoutsPanel() {
  const [rows, setRows] = useState<Row[]>([]);
  const [holdDays, setHoldDays] = useState(15);
  const [filter, setFilter] = useState<Stage | "ALL">("AVAILABLE");
  const [loading, setLoading] = useState(true);
  const [refs, setRefs] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/payouts", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Erro ao carregar repasses.");
    } else {
      setRows(json.rows);
      setHoldDays(json.holdDays);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function registerPayout(orderId: string) {
    setSaving(orderId);
    setError(null);
    try {
      const res = await fetch(`/api/admin/payouts/${orderId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: refs[orderId] ?? "" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Não foi possível registar.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível registar.");
    } finally {
      setSaving(null);
    }
  }

  const count = (k: Stage | "ALL") => (k === "ALL" ? rows.length : rows.filter((r) => r.stage === k).length);
  const shown = rows.filter((r) => filter === "ALL" || r.stage === filter);
  const toPay = rows.filter((r) => r.stage === "AVAILABLE").reduce((t, r) => t + r.professionalNetCents, 0);
  const holding = rows.filter((r) => r.stage === "HOLDING").reduce((t, r) => t + r.professionalNetCents, 0);
  const fees = rows.filter((r) => r.paidAt).reduce((t, r) => t + r.platformFeeCents, 0);

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
          <p className="text-xs font-semibold text-emerald-800">A repassar agora</p>
          <p className="text-2xl font-bold text-emerald-900">{formatCurrencyEUR(toPay)}</p>
        </div>
        <div className="rounded-2xl bg-violet-50 border border-violet-200 p-4">
          <p className="text-xs font-semibold text-violet-800">Em retenção ({holdDays} dias)</p>
          <p className="text-2xl font-bold text-violet-900">{formatCurrencyEUR(holding)}</p>
        </div>
        <div className="rounded-2xl bg-white border border-[#E6E4DD] p-4">
          <p className="text-xs font-semibold text-slate-500">Comissões da plataforma (pagos)</p>
          <p className="text-2xl font-bold text-slate-900">{formatCurrencyEUR(fees)}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {STAGES.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => setFilter(s.key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              filter === s.key ? "bg-[#0F4C5C] text-white" : "bg-white border border-[#E6E4DD] text-slate-700 hover:bg-slate-50"
            }`}
          >
            {s.label} <span className="opacity-60">({count(s.key)})</span>
          </button>
        ))}
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">{error}</div>}

      <div className="bg-white rounded-2xl border border-[#E6E4DD] overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">A carregar...</div>
        ) : shown.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Nada neste filtro.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F7F4] border-b border-[#E6E4DD] text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-4">Pedido</th>
                  <th className="py-3 px-4">Profissional</th>
                  <th className="py-3 px-4 text-right">Pago / Comissão</th>
                  <th className="py-3 px-4 text-right">A repassar</th>
                  <th className="py-3 px-4">Prazo</th>
                  <th className="py-3 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shown.map((r) => (
                  <tr key={r.orderId} className="align-top">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900 line-clamp-1">{r.title}</p>
                      <p className="text-xs text-slate-500 font-mono">{r.trackingCode} · {r.clientName}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-slate-900">{r.professionalName}</p>
                      <p className="text-xs text-slate-500">{r.professionalEmail}</p>
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-slate-600">
                      {formatCurrencyEUR(r.amountCents)}
                      <br />− {formatCurrencyEUR(r.platformFeeCents)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-[#0F4C5C]">
                      {formatCurrencyEUR(r.professionalNetCents)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {r.stage === "PAID_OUT" ? (
                        <span className="flex items-center gap-1 text-[#0E7C66]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {formatDateTimePT(r.payoutAt)}
                          <br />
                          Ref. {r.payoutReference}
                        </span>
                      ) : r.payoutDueAt ? (
                        <span className="flex items-center gap-1">
                          <Hourglass className="w-3.5 h-3.5" /> {formatDatePT(r.payoutDueAt)}
                        </span>
                      ) : (
                        <span className="text-slate-400">
                          {r.stage === "AWAITING_PAYMENT" ? "Sem pagamento" : "Após confirmação"}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {r.stage === "AVAILABLE" && (
                        <div className="flex flex-col items-end gap-1.5">
                          <input
                            value={refs[r.orderId] ?? ""}
                            onChange={(e) => setRefs((s) => ({ ...s, [r.orderId]: e.target.value }))}
                            placeholder="Ref. da transferência"
                            className="w-44 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => registerPayout(r.orderId)}
                            disabled={saving === r.orderId || (refs[r.orderId] ?? "").trim().length < 3}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#0E7C66] hover:bg-[#0B6352] disabled:opacity-50 cursor-pointer"
                          >
                            {saving === r.orderId ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Banknote className="w-3.5 h-3.5" />}
                            Registar repasse
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-[11px] text-slate-500">
        O dinheiro entra na conta EuPago do Tratei. Faça a transferência ao profissional e registe aqui a referência:
        fica no registo de auditoria (PAYOUT_REGISTERED) e o profissional vê o repasse no painel.
      </p>
    </div>
  );
}
