"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { CountryFlag } from "./CountryFlag";
import { getAreaById, getAreaForItem, groupCatalogByArea } from "@/lib/service-areas";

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
  role?: string;
}

/** Data de hoje no formato do campo <input type="date"> (hora local). */
function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Por agora o Tratei.pt só opera em Portugal
const country = "PT" as const;

/**
 * Único formulário de pedido de orçamento do site (homepage, #pedir-orcamento).
 * Aceita ?service=<slug> (salta para os detalhes) ou ?area=<id> na URL.
 */
export function HeroQuoteForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const linkService = searchParams.get("service");
  const linkArea = searchParams.get("area");
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [user, setUser] = useState<SessionUser | null>(null);

  // Passo 1
  const [serviceItemId, setServiceItemId] = useState("");

  // Passo 2
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");

  // Passo 3 (sem registo/palavra-passe — Nome, WhatsApp e Email)
  const [fullName, setFullName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");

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
      const me: SessionUser | null = meData.user ?? null;
      setUser(me);
      // Cliente com sessão: pré-preenche (pode alterar)
      if (me?.role === "CLIENT") {
        setFullName(me.fullName);
        setEmail(me.email);
      }
    });
  }, []);

  // Serviço escolhido por link (?service=) ou área (?area=); senão, o primeiro da lista
  useEffect(() => {
    if (catalog.length === 0) return;
    const bySlug = linkService ? catalog.find((i) => i.slug === linkService) : undefined;
    const area = getAreaById(linkArea);
    const byArea = area
      ? catalog.find((i) => i.slug === area.defaultSlug) ??
        catalog.find((i) => getAreaForItem(i).id === area.id)
      : undefined;
    const preferred =
      bySlug ?? byArea ?? catalog.find((i) => i.slug === "assessoria-migracao") ?? catalog[0];
    setServiceItemId(preferred.id);
    if (bySlug) {
      setError(null);
      setStep(2);
    } else if (linkArea) {
      setStep(1);
    }
    if (bySlug || area) {
      document.getElementById("pedir-orcamento")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [catalog, linkService, linkArea]);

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
    if (!deadline) {
      setError("Indique para quando precisa do serviço.");
      return;
    }
    if (deadline < todayIso()) {
      setError("A data não pode ser anterior a hoje.");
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
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country,
          serviceItemId,
          title,
          description,
          desiredDeadlineAt: deadline,
          guestName: fullName,
          guestWhatsapp: whatsapp,
          guestEmail: email,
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
            Acompanhar o meu pedido
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setStep(1);
              setTitle("");
              setDescription("");
              setDeadline("");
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
          { n: 1 as const, label: "1. Serviço" },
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
                groupCatalogByArea(catalog).map(({ area, items }) => (
                  <optgroup key={area.id} label={area.name}>
                    {items.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.namePt}
                      </option>
                    ))}
                  </optgroup>
                ))
              )}
            </select>
          </div>

          <div className="p-3 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] text-[11px] text-slate-600 leading-relaxed">
            <strong>Isolamento legal:</strong> Pedidos jurídicos e
            contabilísticos só são visíveis a profissionais com cédula
            verificada na respetiva Ordem.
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
              Portugal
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

          <div>
            <label
              htmlFor="hero-deadline"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Para quando precisa? *
            </label>
            <div className="relative">
              <CalendarDays className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="hero-deadline"
                type="date"
                required
                min={todayIso()}
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              A data até à qual gostaria de ter o serviço concluído.
            </p>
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

          <div className="space-y-2.5">
            <div>
              <span className="text-xs font-bold text-slate-800 block">
                Onde devemos enviar o seu link e propostas?
              </span>
              <span className="text-[11px] text-slate-500">
                Não precisa de criar conta nem palavra-passe. Os seus contactos não são mostrados aos profissionais.
              </span>
            </div>
            <input
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="O seu nome completo *"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
            />
            <input
              type="tel"
              required
              autoComplete="tel"
              inputMode="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="WhatsApp * (ex.: +351 912 345 678)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
            />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="O seu email *"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
            />
          </div>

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
