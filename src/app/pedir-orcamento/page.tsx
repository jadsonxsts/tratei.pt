"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Calculator,
  CheckCircle2,
  Clock,
  Euro,
  Lock,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  AlertCircle,
} from "lucide-react";

type CountryCode = "PT" | "ES";
type CategoryGroup = "A_FREE" | "B_LEGAL" | "C_ACCOUNTING";

interface CatalogItem {
  id: string;
  slug: string;
  categoryGroup: CategoryGroup;
  namePt: string;
  descriptionPt: string;
}

interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  role: "CLIENT" | "PROFESSIONAL" | "ADMIN";
}

const URGENCY_OPTIONS = [
  {
    value: "URGENTE",
    label: "Urgente",
    sub: "Nos próximos 2 a 3 dias",
  },
  {
    value: "ESTA_SEMANA",
    label: "Esta semana",
    sub: "Dentro de 7 dias",
  },
  {
    value: "ESTE_MES",
    label: "Este mês",
    sub: "Sem pressa imediata",
  },
  {
    value: "FLEXIVEL",
    label: "Flexível",
    sub: "A combinar com o profissional",
  },
] as const;

function PedirOrcamentoWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialCountry =
    searchParams.get("country") === "ES" ? "ES" : "PT";
  const initialSlug = searchParams.get("service") ?? "";

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [country, setCountry] = useState<CountryCode>(initialCountry);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeGroup, setActiveGroup] = useState<"ALL" | CategoryGroup>("ALL");
  const [selectedServiceId, setSelectedServiceId] = useState("");

  // Passo 2
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [urgency, setUrgency] = useState<
    "URGENTE" | "ESTA_SEMANA" | "ESTE_MES" | "FLEXIVEL"
  >("ESTA_SEMANA");
  const [desiredDeadlineAt, setDesiredDeadlineAt] = useState("");
  const [budgetEur, setBudgetEur] = useState("");
  const [uploadedDocs, setUploadedDocs] = useState<
    Array<{ id: string; originalFileName: string }>
  >([]);
  const [uploading, setUploading] = useState(false);

  // Auth inline no Passo 3 (se visitante ainda não tiver sessão)
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authMode, setAuthMode] = useState<"register" | "login">("register");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [trackingCode, setTrackingCode] = useState<string | null>(null);
  const [trackingUrl, setTrackingUrl] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/catalog").then((r) => r.json()),
      fetch("/api/auth/me").then((r) => (r.ok ? r.json() : { user: null })),
    ]).then(([catData, meData]) => {
      const items: CatalogItem[] = catData.items ?? [];
      setCatalog(items);
      setUser(meData.user ?? null);

      if (initialSlug) {
        const match = items.find((i) => i.slug === initialSlug);
        if (match) {
          setSelectedServiceId(match.id);
          setStep(2);
        }
      }
    });
  }, [initialSlug]);

  const selectedService = catalog.find((c) => c.id === selectedServiceId);

  const filteredCatalog = catalog.filter((item) => {
    const matchesGroup =
      activeGroup === "ALL" || item.categoryGroup === activeGroup;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.namePt.toLowerCase().includes(q) ||
      item.descriptionPt.toLowerCase().includes(q);
    return matchesGroup && matchesSearch;
  });

  async function handleFileUpload(file: File | null) {
    if (!file) return;
    if (!user) {
      setError(
        "Para anexar documentos cifrados agora, inicie sessão ou conclua o passo 3 primeiro."
      );
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", "CLIENT_ATTACHMENT");
      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Erro ao carregar documento.");
        return;
      }
      setUploadedDocs((prev) => [...prev, data.document]);
    } finally {
      setUploading(false);
    }
  }

  async function handleFinalSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      // Se não estiver autenticado, cria conta ou faz login antes de publicar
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
          setError(authData.error ?? "Não foi possível autenticar.");
          return;
        }
        setUser(authData.user);
      }

      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country,
          serviceItemId: selectedServiceId,
          title,
          description,
          urgency,
          desiredDeadlineAt: desiredDeadlineAt || null,
          budgetEur: budgetEur ? Number(budgetEur) : null,
          documentIds: uploadedDocs.map((d) => d.id),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Verifique os campos do seu pedido.");
        return;
      }

      setCreatedId(data.request.id);
      setTrackingCode(data.trackingCode ?? null);
      setTrackingUrl(data.trackingUrl ?? null);
      router.refresh();
    } catch {
      setError("Erro de rede ao publicar o pedido.");
    } finally {
      setSubmitting(false);
    }
  }

  if (createdId) {
    return (
      <div className="max-w-2xl mx-auto my-14 px-4">
        <div className="bg-white rounded-3xl border border-[#E6E4DD] shadow-sm p-8 sm:p-10 text-center space-y-5">
          <div className="h-14 w-14 rounded-2xl bg-emerald-50 text-[#0E7C66] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F8F7F4] text-slate-700 border border-[#E6E4DD]">
              {country === "PT" ? "🇵🇹 Portugal" : "🇪🇸 Espanha"} ·{" "}
              {selectedService?.namePt}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Pedido de orçamento publicado!
            </h1>
            {trackingCode && (
              <p className="text-sm font-mono font-bold text-[#0F4C5C]">
                Código: {trackingCode}
              </p>
            )}
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              O seu pedido foi encaminhado apenas para profissionais verificados
              e habilitados nesta categoria. Guarde o link abaixo para
              acompanhar propostas e andamento a qualquer momento.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href={trackingUrl ?? `/solicitacoes/${createdId}`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white bg-[#0F4C5C] hover:bg-[#0A3642]"
            >
              Acompanhar minha solicitação
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/solicitacoes"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-slate-700 bg-[#F8F7F4] border border-[#E6E4DD] hover:bg-slate-100"
            >
              Todas as solicitações
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Cabeçalho + Stepper estilo Unifreela */}
      <div className="space-y-5">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0E7C66]/10 text-[#0E7C66] text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Gratuito e sem compromisso · Receba propostas verificadas
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Peça orçamentos a profissionais verificados
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
            Escolha o país e o serviço em menos de 2 minutos. Compare propostas
            transparentes em EUR e pague com retenção até à entrega.
          </p>
        </div>

        {/* Barra de progresso 3 passos */}
        <div className="max-w-xl mx-auto">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
            <span className={step >= 1 ? "text-[#0F4C5C]" : ""}>
              1. País e Serviço
            </span>
            <span className={step >= 2 ? "text-[#0F4C5C]" : ""}>
              2. Detalhes e Prazo
            </span>
            <span className={step >= 3 ? "text-[#0F4C5C]" : ""}>
              3. Publicar Pedido
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#E6E4DD] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0F4C5C] to-[#0E7C66] transition-all duration-300"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-sm text-rose-800">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* PASSO 1: PAÍS (PT/ES) + SERVIÇO */}
      {step === 1 && (
        <div className="bg-white rounded-3xl border border-[#E6E4DD] shadow-sm p-6 sm:p-8 space-y-7">
          {/* Escolha do País */}
          <div className="space-y-3">
            <label className="block text-sm font-bold text-slate-900">
              Em que país precisa do serviço?
            </label>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {(
                [
                  {
                    code: "PT",
                    flag: "🇵🇹",
                    name: "Portugal",
                    desc: "Advogados (OA/OSAE), Contabilistas (OCC) e serviços livres",
                  },
                  {
                    code: "ES",
                    flag: "🇪🇸",
                    name: "Espanha",
                    desc: "Profissionais habilitados para processos e serviços em Espanha",
                  },
                ] as const
              ).map((item) => {
                const active = country === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setCountry(item.code)}
                    className={`text-left p-4 sm:p-5 rounded-2xl border-2 transition-all cursor-pointer ${
                      active
                        ? "border-[#0F4C5C] bg-[#0F4C5C]/[0.04] shadow-xs"
                        : "border-[#E6E4DD] hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-2xl" aria-hidden="true">
                        {item.flag}
                      </span>
                      {active && (
                        <CheckCircle2 className="w-5 h-5 text-[#0E7C66]" />
                      )}
                    </div>
                    <p className="font-bold text-slate-900 mt-2 text-base">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filtro + Busca de serviço */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label className="text-sm font-bold text-slate-900">
                Que serviço precisa?
              </label>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar serviço..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-[#F8F7F4] text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25"
                />
              </div>
            </div>

            {/* Tabs de Categoria */}
            <div className="flex flex-wrap gap-2">
              {[
                { key: "ALL", label: "Todos" },
                { key: "A_FREE", label: "Cat. A · Livres" },
                { key: "B_LEGAL", label: "Cat. B · Jurídicos" },
                { key: "C_ACCOUNTING", label: "Cat. C · Contabilidade" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() =>
                    setActiveGroup(tab.key as "ALL" | CategoryGroup)
                  }
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    activeGroup === tab.key
                      ? "bg-[#0F4C5C] text-white"
                      : "bg-[#F8F7F4] text-slate-600 hover:bg-slate-200/70"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Cards clicáveis de Serviços */}
            <div className="grid sm:grid-cols-2 gap-3">
              {filteredCatalog.map((item) => {
                const selected = selectedServiceId === item.id;
                const badge =
                  item.categoryGroup === "A_FREE"
                    ? {
                        label: "Livre · Cat. A",
                        cls: "bg-slate-100 text-slate-700",
                        icon: <Briefcase className="w-4 h-4 text-[#0F4C5C]" />,
                      }
                    : item.categoryGroup === "B_LEGAL"
                      ? {
                          label: "Advogado / Solicitador · Cat. B",
                          cls: "bg-[#0F4C5C]/10 text-[#0F4C5C]",
                          icon: <Scale className="w-4 h-4 text-[#0F4C5C]" />,
                        }
                      : {
                          label: "Contabilista · Cat. C",
                          cls: "bg-[#0E7C66]/10 text-[#0E7C66]",
                          icon: (
                            <Calculator className="w-4 h-4 text-[#0E7C66]" />
                          ),
                        };

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedServiceId(item.id)}
                    className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      selected
                        ? "border-[#0E7C66] bg-[#0E7C66]/[0.04] shadow-xs"
                        : "border-[#E6E4DD] hover:border-[#0F4C5C]/40 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      {selected ? (
                        <CheckCircle2 className="w-4 h-4 text-[#0E7C66]" />
                      ) : (
                        badge.icon
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 text-sm">
                        {item.namePt}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                        {item.descriptionPt}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              Pedidos B e C só são visíveis a profissionais com cédula validada.
            </p>
            <button
              type="button"
              disabled={!selectedServiceId}
              onClick={() => {
                setError(null);
                setStep(2);
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white bg-[#0F4C5C] hover:bg-[#0A3642] disabled:opacity-40 transition-colors cursor-pointer"
            >
              Continuar
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* PASSO 2: DESCRIÇÃO, URGÊNCIA, ORÇAMENTO E ANEXOS */}
      {step === 2 && (
        <div className="bg-white rounded-3xl border border-[#E6E4DD] shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-[#F8F7F4] border border-[#E6E4DD] text-xs font-semibold text-slate-700">
                {country === "PT" ? "🇵🇹 Portugal" : "🇪🇸 Espanha"}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#0F4C5C]/10 text-xs font-semibold text-[#0F4C5C]">
                {selectedService?.namePt}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-xs font-semibold text-slate-500 hover:text-[#0F4C5C] cursor-pointer"
            >
              Alterar serviço
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-900 mb-1.5">
                Título resumido do pedido *
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Revisão de currículo europeu para área de TI em Lisboa"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C]"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-900 mb-1.5">
                Descreva o que precisa *
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explique o contexto, objetivos e dúvidas principais. Não inclua telefone, email ou links externos — os contactos são desbloqueados após pagamento."
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/25 focus:border-[#0F4C5C]"
              />
            </div>

            {/* Urgência estilo Unifreela */}
            <div>
              <label className="block text-sm font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#0F4C5C]" />
                Para quando precisa?
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {URGENCY_OPTIONS.map((opt) => {
                  const active = urgency === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setUrgency(opt.value)}
                      className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        active
                          ? "border-[#0F4C5C] bg-[#0F4C5C]/[0.04]"
                          : "border-[#E6E4DD] hover:border-slate-300"
                      }`}
                    >
                      <p className="text-sm font-bold text-slate-900">
                        {opt.label}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {opt.sub}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-900 mb-1.5">
                  Orçamento estimado (opcional, € EUR)
                </label>
                <div className="relative">
                  <Euro className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={budgetEur}
                    onChange={(e) => setBudgetEur(e.target.value)}
                    placeholder="Ex.: 150"
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-900 mb-1.5">
                  Data limite específica (opcional)
                </label>
                <input
                  type="date"
                  value={desiredDeadlineAt}
                  onChange={(e) => setDesiredDeadlineAt(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            {/* Upload opcional cifrado */}
            <div className="p-4 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-[#0E7C66]" />
                  Anexar documentos (opcional · cifrado AES-256)
                </p>
                <p className="text-xs text-slate-500">
                  Apenas o profissional contratado terá acesso aos ficheiros.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-300 hover:border-[#0F4C5C] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? "A cifrar..." : "Anexar PDF/Imagem"}
                <input
                  type="file"
                  accept=".pdf,image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleFileUpload(e.target.files?.[0] ?? null)
                  }
                />
              </label>
            </div>

            {uploadedDocs.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {uploadedDocs.map((d) => (
                  <span
                    key={d.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-emerald-50 text-emerald-800 border border-emerald-200"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {d.originalFileName}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Voltar
            </button>
            <button
              type="button"
              onClick={() => {
                if (title.trim().length < 5 || description.trim().length < 15) {
                  setError(
                    "Preencha um título (mín. 5 caracteres) e uma descrição (mín. 15 caracteres)."
                  );
                  return;
                }
                setError(null);
                setStep(3);
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white bg-[#0F4C5C] hover:bg-[#0A3642] cursor-pointer"
            >
              Rever e continuar
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* PASSO 3: RESUMO + CONTA RÁPIDA (SE VISITANTE) + PUBLICAR */}
      {step === 3 && (
        <form
          onSubmit={handleFinalSubmit}
          className="bg-white rounded-3xl border border-[#E6E4DD] shadow-sm p-6 sm:p-8 space-y-6"
        >
          <div className="rounded-2xl bg-[#F8F7F4] border border-[#E6E4DD] p-5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-white border border-[#E6E4DD] text-xs font-bold text-slate-800">
                {country === "PT" ? "🇵🇹 Portugal" : "🇪🇸 Espanha"}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#0F4C5C]/10 text-xs font-bold text-[#0F4C5C]">
                {selectedService?.namePt}
              </span>
              {budgetEur && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-xs font-bold text-emerald-800">
                  Orçamento ref.: {budgetEur} €
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            <p className="text-sm text-slate-600 whitespace-pre-wrap">
              {description}
            </p>
          </div>

          {!user ? (
            <div className="space-y-4 pt-1">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Onde devemos enviar as propostas?
                </h3>
                <div className="inline-flex rounded-lg bg-[#F8F7F4] p-0.5 border border-[#E6E4DD] text-xs">
                  <button
                    type="button"
                    onClick={() => setAuthMode("register")}
                    className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                      authMode === "register"
                        ? "bg-white text-[#0F4C5C] shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    Criar conta
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode("login")}
                    className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                      authMode === "login"
                        ? "bg-white text-[#0F4C5C] shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    Já tenho conta
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                {authMode === "register" && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nome completo *
                    </label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ex.: Ana Sofia Mendes"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nome@exemplo.pt"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Palavra-passe *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-2.5 text-sm text-emerald-900">
              <ShieldCheck className="w-5 h-5 text-[#0E7C66] shrink-0" />
              <span>
                A publicar como <strong>{user.fullName}</strong> ({user.email}).
              </span>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
            O Tratei é uma plataforma de intermediação. Os serviços são
            prestados por profissionais independentes. O pagamento fica retido
            na plataforma até à confirmação da entrega.
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Voltar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white bg-[#D96B43] hover:bg-[#C35A34] disabled:opacity-60 shadow-sm cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {submitting ? "A publicar pedido..." : "Publicar Pedido Grátis"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function PedirOrcamentoPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto p-12 text-center text-sm text-slate-500">
          A carregar formulário de orçamento...
        </div>
      }
    >
      <PedirOrcamentoWizard />
    </Suspense>
  );
}
