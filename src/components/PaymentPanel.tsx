"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Landmark,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  QrCode,
  Copy,
  Check,
} from "lucide-react";
import { formatCurrencyEUR, formatDateTimePT } from "@/lib/format";

type Method = "MBWAY" | "MULTIBANCO" | "CREDIT_CARD" | "PIX";

interface PaymentInfo {
  id: string;
  method: Method;
  status: "PENDING" | "PAID" | "FAILED" | "EXPIRED" | "CANCELLED";
  amountCents: number;
  mbEntity: string | null;
  mbReference: string | null;
  expiresAt: string | null;
  redirectUrl: string | null;
  phoneLast4: string | null;
  paidAt: string | null;
}

interface PaymentsResponse {
  viewer: { role: "CLIENT" | "PROFESSIONAL" | "ADMIN" };
  order: { id: string; amountCents: number; paymentStatus: string; paidAt: string | null };
  payments: PaymentInfo[];
  configured: boolean;
  simulation: boolean;
}

const METHODS: { id: Method; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "MBWAY", label: "MB WAY", sub: "Aprovação na app em 5 min", icon: Smartphone },
  { id: "MULTIBANCO", label: "Multibanco", sub: "Referência válida 3 dias", icon: Landmark },
  { id: "CREDIT_CARD", label: "Cartão", sub: "Visa / Mastercard (3-D Secure)", icon: CreditCard },
  { id: "PIX", label: "PIX", sub: "Para quem paga a partir do Brasil", icon: QrCode },
];

/**
 * Pagamento do pedido via EuPago (MB WAY, Multibanco, cartão).
 * O valor fica retido pelo Tratei até à entrega; o profissional recebe o
 * repasse 15 dias depois de o cliente confirmar a entrega.
 */
export function PaymentPanel({
  orderId,
  token,
  trackingCode,
  readOnly = false,
  onPaid,
}: {
  orderId: string;
  token?: string | null;
  trackingCode?: string;
  readOnly?: boolean;
  onPaid?: () => void;
}) {
  const [data, setData] = useState<PaymentsResponse | null>(null);
  const [method, setMethod] = useState<Method>("MBWAY");
  const [phone, setPhone] = useState("");
  const [cpf, setCpf] = useState("");
  const [brPhone, setBrPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const [copied, setCopied] = useState<string | null>(null);

  const qs = token ? `?token=${encodeURIComponent(token)}` : "";
  const onPaidRef = useRef(onPaid);
  onPaidRef.current = onPaid;

  const load = useCallback(async () => {
    const res = await fetch(`/api/orders/${orderId}/payments${qs}`, { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Erro ao carregar o pagamento.");
      return;
    }
    setData((prev) => {
      if (prev && prev.order.paymentStatus === "PENDING" && json.order.paymentStatus !== "PENDING") {
        onPaidRef.current?.();
      }
      return json;
    });
  }, [orderId, qs]);

  useEffect(() => {
    load();
    const iv = setInterval(load, 5000);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(iv);
      clearInterval(tick);
    };
  }, [load]);

  async function startPayment() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/payments${qs}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          method === "MBWAY"
            ? { method, phone }
            : method === "PIX"
              ? { method, cpf, phone: brPhone }
              : { method }
        ),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Não foi possível iniciar o pagamento.");
      const p: PaymentInfo = json.payment;
      if (p.method === "CREDIT_CARD" && p.redirectUrl) {
        // Guarda o acesso para quando a EuPago devolver o cliente ao Tratei
        if (token && trackingCode) sessionStorage.setItem(`tratei_track_${trackingCode}`, token);
        window.location.href = p.redirectUrl;
        return;
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível iniciar o pagamento.");
    } finally {
      setBusy(false);
    }
  }

  async function simulate() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/payments/simulate${qs}`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Falha na simulação.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha na simulação.");
    } finally {
      setBusy(false);
    }
  }

  function copy(value: string, key: string) {
    navigator.clipboard.writeText(value.replace(/\s/g, ""));
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  }

  if (!data) {
    return <div className="p-5 text-sm text-slate-500">{error ?? "A carregar pagamento..."}</div>;
  }

  const { order, payments, viewer } = data;
  const amount = formatCurrencyEUR(order.amountCents);

  if (order.paymentStatus !== "PENDING") {
    return (
      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#0E7C66] shrink-0 mt-0.5" />
        <div className="text-sm text-emerald-900">
          <p className="font-bold">Pagamento de {amount} confirmado</p>
          <p className="text-xs">
            {order.paidAt ? `Pago em ${formatDateTimePT(order.paidAt)}. ` : ""}
            O valor fica retido pelo Tratei e só é libertado ao profissional depois de confirmar a entrega.
          </p>
        </div>
      </div>
    );
  }

  // Profissional e admin veem o aviso de pagamento pendente no cartão do chat
  if (viewer.role !== "CLIENT" || readOnly) return null;

  const pending = payments.find((p) => p.status === "PENDING");
  const remaining = pending?.expiresAt ? Math.max(0, new Date(pending.expiresAt).getTime() - now) : 0;
  const mm = String(Math.floor(remaining / 60000)).padStart(2, "0");
  const ss = String(Math.floor((remaining % 60000) / 1000)).padStart(2, "0");

  return (
    <div className="rounded-2xl border-2 border-[#D96B43]/40 bg-white p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[#D96B43]">Pagamento protegido</p>
          <h3 className="text-lg font-bold text-slate-900">Pagar {amount} para iniciar o serviço</h3>
          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
            <Lock className="w-3 h-3" /> Processado pela EuPago · o Tratei retém o valor até confirmar a entrega
          </p>
        </div>
      </div>

      {/* Pagamento pendente em curso */}
      {pending && pending.method === "MBWAY" && (
        <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-[#0F4C5C] animate-spin shrink-0" />
          <div className="text-sm">
            <p className="font-bold text-slate-900">Aprove o pagamento na app MB WAY</p>
            <p className="text-xs text-slate-600">
              Enviámos o pedido para o número terminado em {pending.phoneLast4}. Tempo restante: {mm}:{ss}
            </p>
          </div>
        </div>
      )}

      {pending && pending.method === "PIX" && (
        <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-[#0F4C5C] animate-spin shrink-0" />
          <div className="text-sm">
            <p className="font-bold text-slate-900">Aprove o PIX na app do seu banco</p>
            <p className="text-xs text-slate-600">
              Enviámos o pedido de pagamento de {amount} para o telemóvel terminado em {pending.phoneLast4}. A
              confirmação aparece aqui automaticamente.
            </p>
          </div>
        </div>
      )}

      {pending && pending.method === "MULTIBANCO" && (
        <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] space-y-3">
          <p className="text-sm font-bold text-slate-900">Pague no Multibanco ou no homebanking</p>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { k: "Entidade", v: pending.mbEntity ?? "" },
              { k: "Referência", v: pending.mbReference ?? "" },
              { k: "Valor", v: amount },
            ].map((f) => (
              <button
                key={f.k}
                type="button"
                onClick={() => copy(f.v, f.k)}
                className="rounded-xl bg-white border border-slate-200 p-2.5 hover:border-[#0F4C5C]/40 cursor-pointer"
                title="Copiar"
              >
                <p className="text-[10px] uppercase font-bold text-slate-400">{f.k}</p>
                <p className="font-mono font-bold text-slate-900 text-sm sm:text-base flex items-center justify-center gap-1">
                  {f.v}
                  {copied === f.k ? <Check className="w-3 h-3 text-[#0E7C66]" /> : <Copy className="w-3 h-3 text-slate-300" />}
                </p>
              </button>
            ))}
          </div>
          {pending.expiresAt && (
            <p className="text-xs text-slate-500">Válida até {formatDateTimePT(pending.expiresAt)}. A confirmação é automática.</p>
          )}
        </div>
      )}

      {pending && pending.method === "CREDIT_CARD" && pending.redirectUrl && (
        <a
          href={pending.redirectUrl}
          className="block p-4 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] text-sm font-semibold text-[#0F4C5C]"
        >
          Continuar o pagamento com cartão →
        </a>
      )}

      {/* Escolha do método */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {METHODS.map((m) => {
          const active = method === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMethod(m.id)}
              className={`text-left p-3.5 rounded-xl border-2 transition-colors cursor-pointer ${
                active ? "border-[#0F4C5C] bg-[#0F4C5C]/[0.04]" : "border-[#E6E4DD] hover:border-slate-300"
              }`}
            >
              <m.icon className={`w-5 h-5 ${active ? "text-[#0F4C5C]" : "text-slate-400"}`} />
              <p className="font-bold text-sm text-slate-900 mt-1">{m.label}</p>
              <p className="text-[11px] text-slate-500">{m.sub}</p>
            </button>
          );
        })}
      </div>

      {method === "MBWAY" && (
        <div>
          <label htmlFor="mbway-phone" className="block text-xs font-bold text-slate-700 mb-1">
            Telemóvel associado ao MB WAY
          </label>
          <div className="flex items-center rounded-xl border border-slate-300 focus-within:ring-2 focus-within:ring-[#0F4C5C]/25 overflow-hidden">
            <span className="px-3 text-sm text-slate-500 bg-[#F8F7F4] border-r border-slate-200 py-2.5">+351</span>
            <input
              id="mbway-phone"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="912 345 678"
              className="flex-1 px-3 py-2.5 text-sm outline-none"
            />
          </div>
        </div>
      )}

      {method === "PIX" && (
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="pix-cpf" className="block text-xs font-bold text-slate-700 mb-1">
              CPF do pagador
            </label>
            <input
              id="pix-cpf"
              inputMode="numeric"
              value={cpf}
              onChange={(e) => setCpf(e.target.value)}
              placeholder="000.000.000-00"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label htmlFor="pix-phone" className="block text-xs font-bold text-slate-700 mb-1">
              Celular (Brasil)
            </label>
            <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden">
              <span className="px-3 text-sm text-slate-500 bg-[#F8F7F4] border-r border-slate-200 py-2.5">+55</span>
              <input
                id="pix-phone"
                inputMode="numeric"
                value={brPhone}
                onChange={(e) => setBrPhone(e.target.value)}
                placeholder="11 99999 9999"
                className="flex-1 px-3 py-2.5 text-sm outline-none"
              />
            </div>
          </div>
          <p className="sm:col-span-2 text-[11px] text-slate-500">
            Cobrança em euros ({amount}); o banco converte para reais. O CPF é enviado só à EuPago e não fica guardado no Tratei.
          </p>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      <button
        type="button"
        onClick={startPayment}
        disabled={
          busy ||
          (method === "MBWAY" && phone.replace(/\D/g, "").length < 9) ||
          (method === "PIX" && (cpf.replace(/\D/g, "").length !== 11 || brPhone.replace(/\D/g, "").length < 10))
        }
        className="w-full py-3 rounded-xl font-bold text-sm text-white bg-[#D96B43] hover:bg-[#C35A34] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
        {method === "MBWAY"
          ? `Enviar pedido MB WAY de ${amount}`
          : method === "MULTIBANCO"
            ? "Gerar referência Multibanco"
            : method === "PIX"
              ? `Enviar pedido PIX de ${amount}`
              : `Pagar ${amount} com cartão`}
      </button>

      {data.simulation && pending && (
        <div className="p-3 rounded-xl border border-dashed border-violet-300 bg-violet-50 flex items-center justify-between gap-3">
          <p className="text-[11px] text-violet-900">
            <strong>Modo de simulação (só desenvolvimento):</strong> sem chave EuPago, nada é cobrado.
          </p>
          <button
            type="button"
            onClick={simulate}
            disabled={busy}
            className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 shrink-0 cursor-pointer"
          >
            Simular pagamento recebido
          </button>
        </div>
      )}
    </div>
  );
}
