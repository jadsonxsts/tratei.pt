"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatCurrencyEUR, formatDatePT, formatDateTimePT } from "@/lib/format";
import {
  Clock,
  Eye,
  FileText,
  Inbox,
  Search,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  Briefcase,
  ClipboardList,
  Share2,
  RefreshCw,
  Check,
} from "lucide-react";

interface RequestCard {
  id: string;
  trackingCode?: string | null;
  trackingToken?: string | null;
  country: "PT" | "ES";
  categoryGroup: string;
  title: string;
  description: string;
  urgency: string | null;
  desiredDeadlineAt?: string | null;
  budgetCents: number | null;
  status: string;
  createdAt: string;
  clientFirstName?: string;
  serviceItem: {
    namePt: string;
  };
  myProposal?: {
    id: string;
    totalWithVatCents: number;
    deliveryDays: number;
  } | null;
  _count: {
    proposals: number;
    documents?: number;
  };
}

export default function SolicitacoesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState("");
  const [role, setRole] = useState<"CLIENT" | "PROFESSIONAL" | "ADMIN" | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<"mine" | "opportunities">("mine");

  const [myRequests, setMyRequests] = useState<RequestCard[]>([]);
  const [opportunities, setOpportunities] = useState<RequestCard[]>([]);
  const [blockedReason, setBlockedReason] = useState<string | null>(null);
  const [approvedCategories, setApprovedCategories] = useState<string[]>([]);

  const [countryFilter, setCountryFilter] = useState<"ALL" | "PT" | "ES">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function loadAll() {
    setLoading(true);
    try {
      const meRes = await fetch("/api/auth/me");
      if (!meRes.ok) {
        router.push("/entrar");
        return;
      }
      const meData = await meRes.json();
      const userRole = meData.user?.role ?? "CLIENT";
      setRole(userRole);
      setUserEmail(meData.user?.email ?? "");

      const mineRes = await fetch("/api/requests?scope=mine");
      const mineData = mineRes.ok ? await mineRes.json() : { requests: [] };
      setMyRequests(mineData.requests ?? []);

      if (userRole === "PROFESSIONAL" || userRole === "ADMIN") {
        const oppRes = await fetch("/api/requests");
        const oppData = oppRes.ok ? await oppRes.json() : { requests: [] };
        setOpportunities(oppData.requests ?? []);
        setBlockedReason(oppData.blockedReason ?? null);
        setApprovedCategories(oppData.approvedCategories ?? []);

        if (
          (mineData.requests?.length ?? 0) === 0 &&
          (oppData.requests?.length ?? 0) > 0
        ) {
          setActiveTab("opportunities");
        }
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleCopyTracking(req: RequestCard) {
    const code = req.trackingCode ?? req.id;
    const url =
      activeTab === "mine"
        ? req.trackingToken
          ? `${window.location.origin}/acompanhar?codigo=${encodeURIComponent(code)}&token=${encodeURIComponent(req.trackingToken)}`
          : userEmail
            ? `${window.location.origin}/acompanhar?codigo=${encodeURIComponent(code)}&email=${encodeURIComponent(userEmail)}`
            : `${window.location.origin}/solicitacoes/${req.id}`
        : `${window.location.origin}/solicitacoes/${req.id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(req.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  const currentList = activeTab === "mine" ? myRequests : opportunities;

  const filtered = currentList.filter((r) => {
    const matchCountry =
      countryFilter === "ALL" || r.country === countryFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      r.title.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      r.serviceItem.namePt.toLowerCase().includes(q) ||
      (r.trackingCode ?? "").toLowerCase().includes(q);
    return matchCountry && matchSearch;
  });

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-12 text-center text-sm text-slate-500">
        A carregar solicitações...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Cabeçalho estilo Print 1 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              {activeTab === "opportunities"
                ? "Solicitações Públicas"
                : "Minhas Solicitações"}
            </h1>
            <p className="text-xs text-slate-500">
              Portugal &amp; Espanha · Profissionais verificados
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#0F4C5C]/10 text-[#0F4C5C] border border-[#0F4C5C]/15">
            Comissão: 10% a 15%
          </span>
          <button
            type="button"
            onClick={loadAll}
            className="p-2 rounded-xl bg-white border border-[#E6E4DD] text-slate-600 hover:text-[#0F4C5C] cursor-pointer"
            title="Atualizar lista"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <Link
            href="/pedir-orcamento"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm text-white bg-[#D96B43] hover:bg-[#C35A34] shadow-xs"
          >
            <Sparkles className="w-4 h-4" />
            Nova Solicitação
          </Link>
        </div>
      </div>

      {/* Barra de Abas e Filtros */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-[#E6E4DD]">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("mine")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "mine"
                ? "bg-[#0F4C5C] text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            Minhas Solicitações ({myRequests.length})
          </button>

          {(role === "PROFESSIONAL" || role === "ADMIN") && (
            <button
              type="button"
              onClick={() => setActiveTab("opportunities")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === "opportunities"
                  ? "bg-[#0F4C5C] text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Briefcase className="w-4 h-4" />
              {role === "ADMIN"
                ? `Todas (${opportunities.length})`
                : `Solicitações Públicas (${opportunities.length})`}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Código TR ou serviço..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-[#F8F7F4] text-xs sm:text-sm focus:bg-white focus:outline-none"
            />
          </div>
          {(["ALL", "PT", "ES"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCountryFilter(c)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                countryFilter === c
                  ? "bg-[#0E7C66] text-white"
                  : "bg-[#F8F7F4] text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {c === "ALL" ? "Todos" : c === "PT" ? "🇵🇹 PT" : "🇪🇸 ES"}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "opportunities" && blockedReason && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-sm text-amber-900">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <p className="font-bold">Acesso bloqueado até aprovação manual</p>
            <p className="text-xs mt-0.5">{blockedReason}</p>
          </div>
        </div>
      )}

      {activeTab === "opportunities" &&
        role === "PROFESSIONAL" &&
        !blockedReason &&
        approvedCategories.length > 0 && (
          <div className="px-4 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900">
            Categorias habilitadas:{" "}
            <strong>
              {approvedCategories
                .map((c) =>
                  c === "A_FREE"
                    ? "Cat. A (Livres)"
                    : c === "B_LEGAL"
                      ? "Cat. B (Jurídicos)"
                      : "Cat. C (Contabilidade)"
                )
                .join(", ")}
            </strong>
          </div>
        )}

      {/* LISTA HORIZONTAL ESTILO PRINT 1 */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E6E4DD] p-12 text-center space-y-3">
          <Inbox className="w-10 h-10 text-slate-300 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">
            Nenhuma solicitação encontrada
          </h2>
          <p className="text-sm text-slate-500">
            {activeTab === "mine"
              ? "Crie uma solicitação de orçamento para receber propostas."
              : "Não há solicitações abertas nas suas categorias neste filtro."}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((req) => {
            const code =
              req.trackingCode ?? `TR${req.id.slice(-6).toUpperCase()}`;
            const borderAccent =
              req.categoryGroup === "B_LEGAL"
                ? "border-l-[#0F4C5C]"
                : req.categoryGroup === "C_ACCOUNTING"
                  ? "border-l-[#0E7C66]"
                  : "border-l-[#D96B43]";

            const trackingHref =
              activeTab === "mine"
                ? req.trackingToken
                  ? `/acompanhar?codigo=${encodeURIComponent(code)}&token=${encodeURIComponent(req.trackingToken)}`
                  : userEmail
                    ? `/acompanhar?codigo=${encodeURIComponent(code)}&email=${encodeURIComponent(userEmail)}`
                    : `/solicitacoes/${req.id}`
                : `/solicitacoes/${req.id}`;

            return (
              <div
                key={req.id}
                className={`bg-white rounded-2xl border border-[#E6E4DD] border-l-4 ${borderAccent} p-5 shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4`}
              >
                <div className="space-y-2.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      Publicado em: {formatDateTimePT(req.createdAt)}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-[#0E7C66] border border-emerald-200">
                        Novo
                      </span>
                      {req.myProposal && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0F4C5C]/10 text-[#0F4C5C]">
                          <CheckCircle2 className="w-3 h-3" /> Proposta enviada
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900 text-base">
                      {code}
                    </span>
                    <span className="text-slate-300">·</span>
                    <h2 className="font-bold text-slate-900 text-base truncate">
                      {req.title}
                    </h2>
                  </div>

                  {/* Pills coloridas estilo Print 1 */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-full font-semibold bg-[#0F4C5C]/10 text-[#0F4C5C]">
                      {req.serviceItem.namePt}
                    </span>
                    <span className="px-2.5 py-1 rounded-full font-semibold bg-slate-100 text-slate-700">
                      {req.categoryGroup === "A_FREE"
                        ? "Cat. A · Livre"
                        : req.categoryGroup === "B_LEGAL"
                          ? "Cat. B · Jurídico"
                          : "Cat. C · Contabilidade"}
                    </span>
                    <span className="px-2.5 py-1 rounded-full font-semibold bg-amber-50 text-amber-900 border border-amber-200/70">
                      {req.country === "PT" ? "🇵🇹 Portugal" : "🇪🇸 Espanha"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-0.5">
                    <span>
                      Orçamento:{" "}
                      <strong className="text-slate-800">
                        {req.budgetCents
                          ? formatCurrencyEUR(req.budgetCents)
                          : "A combinar"}
                      </strong>
                    </span>
                    {req.desiredDeadlineAt && (
                      <span>
                        Prazo desejado:{" "}
                        <strong className="text-slate-800">
                          {formatDatePT(req.desiredDeadlineAt)}
                        </strong>
                      </span>
                    )}
                    <span>
                      <strong className="text-slate-800">
                        {req._count.proposals}
                      </strong>{" "}
                      proposta(s)
                    </span>
                  </div>
                </div>

                {/* Ações à direita (igual Print 1) */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyTracking(req)}
                    className="p-2.5 rounded-xl border border-[#E6E4DD] text-slate-500 hover:text-[#0F4C5C] hover:bg-slate-50 cursor-pointer"
                    title="Copiar link de acompanhamento"
                  >
                    {copiedId === req.id ? (
                      <Check className="w-4 h-4 text-[#0E7C66]" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                  </button>
                  <Link
                    href={trackingHref}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white bg-[#0F4C5C] hover:bg-[#0A3642] shadow-xs transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                    {activeTab === "mine" ? "Acompanhar" : "Ver Detalhes"}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
