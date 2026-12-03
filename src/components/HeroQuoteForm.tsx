"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Euro,
  ShieldCheck,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { CountryFlag } from "./CountryFlag";
import { CountrySelector, type CountryOption } from "./CountrySelector";

interface CatalogItem {
  id: string;
  slug: string;
  categoryGroup: "A_FREE" | "B_LEGAL" | "C_ACCOUNTING";
  namePt: string;
}

interface SessionUser {
  id: string;
  fullName: string;
  email: string;
}

interface HeroQuoteFormProps {
  country: CountryOption;
  onCountryChange: (c: CountryOption) => void;
}

const URGENCY_OPTIONS = [
  { value: "URGENTE", label: "Urgente (2–3 dias)" },
  { value: "ESTA_SEMANA", label: "Esta semana" },
  { value: "ESTE_MES", label: "Este mês" },
  { value: "FLEXIVEL", label: "Flexível" },
] as const;

export function HeroQuoteForm({
  country,
  onCountryChange,
}: HeroQuoteFormProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [user, setUser] = useState<SessionUser | null>(null);

  // Passo 1
  const [serviceItemId, setServiceItemId] = useState("");

  // Passo 2
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [urgency, setUrgency] = useState<
    "URGENTE" | "ESTA_SEMANA" | "ESTE_MES" | "FLEXIVEL"
  >("ESTA_SEMANA");
  const [budgetEur, setBudgetEur] = useState("");

  // Passo 3 (auth inline se visitante)
  const [authMode, setAuthMode] = useState<"register" | "login">("register");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    id: string;
    trackingCode: string;
    trackingUrl: string;
  } | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/catalog").then((r) => r.json()),
      fetch("/api/auth/me").then((r) => (r.ok ? r.json() : { user: null })),
    ]).then(([catData, meData]) => {
      const items: CatalogItem[] = catData.items ?? [];
      setCatalog(items);
      if (items.length > 0) {
        const preferred =
          items.find((i) => i.slug === "assessoria-migracao") ?? items[0];
        setServiceItemId(preferred.id);
      }
      setUser(meData.user ?? null);
    });
  }, []);

  const selectedService = catalog.find((c) => c.id === serviceItemId);

  function goToStep2() {
    if (!serviceItemId) {
      setError("Selecione o serviço pretendido.");
      return;
    }
    setError(null);
    setStep(2);
  }

  function goToStep3() {
    if (title.trim().length < 5) {
      setError("Escreva um título breve (mínimo 5 caracteres).");
      return;
    }
    if (description.trim().length < 15) {
      setError("Descreva o que precisa (mínimo 15 caracteres).");
      return;
    }
    setError(null);
    setStep(3);
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (!user) {
        const endpoint =
          authMode === "register" ? "/api/auth/register" : "/api/auth/login";
        const payload =
          authMode === "register"
            ? { fullName, email, password, role: "CLIENT" }
            : { email, password };

        const authRes = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const authData = await authRes.json();
        if (!authRes.ok) {
          setError(authData.error ?? "Erro ao autenticar conta.");
          return;
        }
        setUser(authData.user);
      }

      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country,
          serviceItemId,
          title,
          description,
          urgency,
          budgetEur: budgetEur ? Number(budgetEur) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Verifique os dados do pedido.");
        return;
      }

      setResult({
        id: data.request.id,
        trackingCode: data.trackingCode,
        trackingUrl: data.trackingUrl,
      });
      router.refresh();
    } catch {
      setError("Erro de rede ao publicar pedido.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="bg-white rounded-3xl border border-[#E6E4DD] shadow-xl shadow-slate-900/5 p-6 sm:p-7 text-center space-y-4">
        <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-[#0E7C66] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <p className="text-xs font-mono font-bold text-[#0F4C5C]">
            Código: {result.trackingCode}
          </p>
          <h2 className="text-xl font-bold text-slate-900">
            Solicitação publicada!
          </h2>
          <p className="text-xs text-slate-600">
            Profissionais verificados nesta categoria já podem ver o seu pedido
            e enviar propostas.
          </p>
        </div>
        <div className="flex flex-col gap-2 pt-1">
          <Link
            href={result.trackingUrl}
            className="w-full py-3 rounded-xl font-bold text-sm text-white bg-[#0F4C5C] hover:bg-[#0A3642] inline-flex items-center justify-center gap-2"
          >
            Acompanhar minha solicitação
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setStep(1);
              setTitle("");
              setDescription("");
              setBudgetEur("");
            }}
            className="text-xs font-semibold text-slate-500 hover:text-[#0F4C5C] py-1 cursor-pointer"
          >
            Fazer outra solicitação
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-[#E6E4DD] shadow-xl shadow-slate-900/5 p-6 sm:p-7 space-y-5">
      {/* Topo do cartão */}
      <div className="flex items-center justify-between gap-2">
        <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#0F4C5C]/10 text-[#0F4C5C]">
          Área do Cliente
        </span>
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#F8F7F4] border border-[#E6E4DD] text-slate-700">
          <CountryFlag country="PT" className="w-4 h-3" />
          <span>Portugal</span>
          <span className="text-slate-300">·</span>
          <CountryFlag country="ES" className="w-4 h-3" />
          <span>Espanha</span>
        </span>
      </div>

      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Solicitar Orçamento Grátis
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Preencha os 3 passos aqui mesmo e receba propostas verificadas.
        </p>
      </div>

      {/* Stepper interativo de 3 passos */}
      <div className="grid grid-cols-3 gap-1.5 text-[11px] font-semibold">
        {[
          { n: 1 as const, label: "1. País & Serviço" },
          { n: 2 as const, label: "2. Detalhes" },
          { n: 3 as const, label: "3. Publicar" },
        ].map((item) => (
          <button
            key={item.n}
            type="button"
            disabled={item.n > step}
            onClick={() => item.n < step && setStep(item.n)}
            className={`p-2 rounded-xl text-center transition-colors ${
              step === item.n
                ? "bg-[#0F4C5C] text-white"
                : item.n < step
                  ? "bg-emerald-50 text-[#0E7C66] border border-emerald-200 cursor-pointer"
                  : "bg-[#F8F7F4] text-slate-400 border border-[#E6E4DD]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* PASSO 1 */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Onde precisa do serviço?
            </label>
            <CountrySelector
              value={country}
              onChange={onCountryChange}
              className="w-full"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="hero-service-select"
              className="block text-xs font-bold text-slate-700"
            >
              Qual serviço procura?
            </label>
            <select
              id="hero-service-select"
              value={serviceItemId}
              onChange={(e) => setServiceItemId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C]"
            >
              {catalog.length === 0 ? (
                <option value="">A carregar serviços...</option>
              ) : (
                catalog.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.namePt} (
                    {s.categoryGroup === "A_FREE"
                      ? "Cat. A"
                      : s.categoryGroup === "B_LEGAL"
                        ? "Cat. B"
                        : "Cat. C"}
                    )
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="p-3 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] text-[11px] text-slate-600 leading-relaxed">
            <strong>Isolamento legal:</strong> Pedidos jurídicos (Cat. B) e
            contabilísticos (Cat. C) só são visíveis a profissionais com cédula
            verificada.
          </div>

          <button
            type="button"
            onClick={goToStep2}
            className="w-full h-12 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-[#0F4C5C] to-[#0E7C66] hover:opacity-95 shadow-sm flex items-center justify-center gap-2 transition-opacity cursor-pointer"
          >
            Avançar
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* PASSO 2 */}
      {step === 2 && (
        <div className="space-y-3.5">
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F8F7F4] border border-[#E6E4DD] font-semibold text-slate-700">
              <CountryFlag country={country} className="w-4 h-3" />
              {country === "PT" ? "Portugal" : "Espanha"}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#0F4C5C]/10 font-semibold text-[#0F4C5C] truncate">
              {selectedService?.namePt}
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Título resumido do pedido *
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Pedido de visto D7 ou nacionalidade"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Descreva o que precisa *
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explique o seu caso (não inclua telefone, email ou links)."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Urgência
              </label>
              <select
                value={urgency}
                onChange={(e) =>
                  setUrgency(
                    e.target.value as
                      | "URGENTE"
                      | "ESTA_SEMANA"
                      | "ESTE_MES"
                      | "FLEXIVEL"
                  )
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white"
              >
                {URGENCY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Orçamento ref. (€)
              </label>
              <div className="relative">
                <Euro className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  min="0"
                  value={budgetEur}
                  onChange={(e) => setBudgetEur(e.target.value)}
                  placeholder="Opcional"
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 bg-[#F8F7F4] hover:bg-slate-200/70 inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Voltar
            </button>
            <button
              type="button"
              onClick={goToStep3}
              className="flex-1 py-2.5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-[#0F4C5C] to-[#0E7C66] hover:opacity-95 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              Avançar
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* PASSO 3 */}
      {step === 3 && (
        <form onSubmit={handlePublish} className="space-y-3.5">
          <div className="p-3.5 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-slate-900">
              <CountryFlag country={country} className="w-4 h-3" />
              <span>{selectedService?.namePt}</span>
            </div>
            <p className="font-semibold text-slate-800">{title}</p>
            <p className="text-slate-500 line-clamp-2">{description}</p>
          </div>

          {user ? (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0E7C66] shrink-0" />
              <span>
                A publicar como <strong>{user.fullName}</strong> ({user.email})
              </span>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Seus dados para receber propostas
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setAuthMode(authMode === "register" ? "login" : "register")
                  }
                  className="text-[11px] font-semibold text-[#0F4C5C] underline cursor-pointer"
                >
                  {authMode === "register" ? "Já tenho conta" : "Criar conta"}
                </button>
              </div>
              {authMode === "register" && (
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nome completo *"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email *"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Palavra-passe (mín. 8 caracteres) *"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 bg-[#F8F7F4] hover:bg-slate-200/70 inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Voltar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 rounded-xl font-bold text-sm text-white bg-[#D96B43] hover:bg-[#C35A34] disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {submitting ? "A publicar..." : "Publicar Pedido Grátis"}
            </button>
          </div>
        </form>
      )}

      <p className="text-center text-[11px] text-slate-500">
        ✓ Gratuito (Padrão) · ✓ Sem compromisso · ✓ Preços em € EUR
      </p>
    </div>
  );
}
