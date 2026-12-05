"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  formatCurrencyEUR,
  formatDatePT,
  formatDateTimePT,
} from "@/lib/format";
import { VerifiedBadge } from "@/components/StatusBadge";
import { OrderChat } from "@/components/OrderChat";
import { PaymentPanel } from "@/components/PaymentPanel";
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  AlertCircle,
  Copy,
  Check,
  Eye,
  MessageSquare,
  Loader2,
} from "lucide-react";

interface TrackingProposal {
  id: string;
  priceCents: number;
  totalWithVatCents: number;
  deliveryDays: number;
  scopeDescription: string;
  status: string;
  createdAt: string;
  professionalProfile: {
    id: string;
    headline: string | null;
    bio: string | null;
    verifiedBadge: boolean;
    vatRegime: string;
    city: string;
    user: { fullName: string };
  };
}

interface TrackingRequest {
  id: string;
  trackingCode: string;
  trackingToken: string | null;
  country: "PT" | "ES";
  categoryGroup: string;
  title: string;
  description: string;
  urgency: string | null;
  desiredDeadlineAt: string | null;
  budgetCents: number | null;
  status: string;
  createdAt: string;
  clientName: string;
  clientEmail: string;
  serviceItem: {
    namePt: string;
  };
  documents: Array<{
    id: string;
    originalFileName: string;
    createdAt: string;
  }>;
  proposals: TrackingProposal[];
  order: {
    id: string;
    proposalId?: string;
    paymentStatus: string;
    deliveredAt: string | null;
    confirmedAt: string | null;
  } | null;
}

const STATUS_LABELS: Record<string, string> = {
  OPEN: "A AGUARDAR ESCOLHA",
  PROPOSAL_ACCEPTED: "PROPOSTA ACEITE",
  IN_PROGRESS: "EM CURSO",
  DELIVERED: "ENTREGUE · CONFIRME",
  COMPLETED: "CONCLUÍDO",
  DISPUTED: "EM DISPUTA",
  CANCELLED: "CANCELADO",
};

function AcompanharContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const urlCodigo = searchParams.get("codigo") ?? "";
  // Ao voltar da página de cartão da EuPago o link não traz o token: recupera-o da sessão
  const urlToken =
    searchParams.get("token") ??
    (typeof window !== "undefined" && searchParams.get("codigo")
      ? sessionStorage.getItem(`tratei_track_${searchParams.get("codigo")}`) ?? ""
      : "");
  const paymentReturn = searchParams.get("pagamento");
  const urlEmail = searchParams.get("email") ?? "";
  const isAdminPreview = searchParams.get("preview") === "admin";

  const [codigoInput, setCodigoInput] = useState(urlCodigo);
  const [emailInput, setEmailInput] = useState(urlEmail);

  const [loading, setLoading] = useState(
    Boolean(urlCodigo && (urlToken || urlEmail))
  );
  const [error, setError] = useState<string | null>(null);
  const [request, setRequest] = useState<TrackingRequest | null>(null);
  const [recommendedId, setRecommendedId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<
    "propostas" | "detalhes" | "andamento" | "conversa"
  >("propostas");
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [acceptNotice, setAcceptNotice] = useState<string | null>(null);

  async function fetchTracking(params: {
    codigo: string;
    token?: string;
    email?: string;
  }) {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ codigo: params.codigo });
      if (params.token) qs.set("token", params.token);
      else if (params.email) qs.set("email", params.email);

      const res = await fetch(`/api/tracking?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setRequest(null);
        setError(data.error ?? "Solicitação não encontrada.");
        return;
      }
      setRequest(data.request);
      setRecommendedId(data.recommendedProposalId ?? null);
      if (data.request?.order) setActiveTab("conversa");
    } catch {
      setError("Erro de rede ao consultar o andamento.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (urlCodigo && (urlToken || urlEmail)) {
      fetchTracking({ codigo: urlCodigo, token: urlToken, email: urlEmail });
    }
  }, [urlCodigo, urlToken, urlEmail]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!codigoInput.trim() || !emailInput.trim()) return;
    router.push(
      `/acompanhar?codigo=${encodeURIComponent(codigoInput.trim())}&email=${encodeURIComponent(emailInput.trim())}`
    );
  }

  async function handleAccept(proposalId: string) {
    if (!request) return;
    if (isAdminPreview) {
      setAcceptNotice("Modo administrador: só o cliente pode aceitar propostas.");
      return;
    }
    setAcceptingId(proposalId);
    setAcceptNotice(null);
    try {
      // O token vem do link; se o cliente entrou por email, a API devolve-o.
      const tok = urlToken || request.trackingToken;
      const qs = tok ? `?token=${encodeURIComponent(tok)}` : "";
      const res = await fetch(`/api/requests/${request.id}/accept${qs}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposalId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAcceptNotice(data.error ?? "Não foi possível aceitar a proposta.");
        return;
      }
      await fetchTracking({ codigo: urlCodigo, token: urlToken, email: urlEmail });
      setActiveTab("conversa");
    } finally {
      setAcceptingId(null);
    }
  }

  function handleCopyLink() {
    if (!request) return;
    const url = request.trackingToken
      ? `${window.location.origin}/acompanhar?codigo=${encodeURIComponent(request.trackingCode)}&token=${encodeURIComponent(request.trackingToken)}`
      : `${window.location.origin}/acompanhar?codigo=${encodeURIComponent(request.trackingCode)}&email=${encodeURIComponent(request.clientEmail)}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Ecrã de busca se não houver código/email na URL ou erro
  if (!request && !loading) {
    return (
      <div className="max-w-lg mx-auto my-14 px-4">
        <div className="bg-white rounded-3xl border border-[#E6E4DD] shadow-sm p-7 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="h-12 w-12 rounded-2xl bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center mx-auto">
              <Search className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              Acompanhar Solicitação
            </h1>
            <p className="text-sm text-slate-600">
              Insira o código da sua solicitação (ex.: <code>TR482910</code>) e
              o email utilizado para ver propostas e o estado do pedido.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSearchSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Código da Solicitação *
              </label>
              <input
                required
                value={codigoInput}
                onChange={(e) => setCodigoInput(e.target.value)}
                placeholder="Ex.: TR482910"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Email do Cliente *
              </label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="nome@exemplo.pt"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl font-semibold text-sm text-white bg-[#0F4C5C] hover:bg-[#0A3642] cursor-pointer"
            >
              Ver andamento e propostas
            </button>
          </form>

          <p className="text-center text-xs text-slate-500">
            Ainda não fez um pedido?{" "}
            <Link
              href="/pedir-orcamento"
              className="text-[#0F4C5C] font-semibold underline"
            >
              Pedir orçamento grátis
            </Link>
          </p>
        </div>
      </div>
    );
  }

  if (loading || !request) {
    return (
      <div className="max-w-4xl mx-auto p-14 text-center text-sm text-slate-500">
        A carregar o painel da sua solicitação...
      </div>
    );
  }

  const canAccept = request.status === "OPEN" && !request.order && !isAdminPreview;
  const recommended =
    request.proposals.find((p) => p.id === recommendedId) ??
    request.proposals[0] ??
    null;

  const steps = [
    {
      label: "Pedido Publicado",
      done: true,
      sub: formatDateTimePT(request.createdAt),
    },
    {
      label: "Propostas Recebidas",
      done: request.proposals.length > 0,
      sub:
        request.proposals.length > 0
          ? `${request.proposals.length} proposta(s) disponível(is)`
          : "A aguardar profissionais verificados",
    },
    {
      label: "Pagamento Protegido",
      done: request.status !== "OPEN",
      sub: "Retido na plataforma até à entrega",
    },
    {
      label: "Entrega Confirmada",
      done: request.status === "COMPLETED",
      sub: "Avaliação e conclusão do serviço",
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {isAdminPreview && (
        <div className="sticky top-[88px] z-30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-amber-50 border border-amber-300 shadow-sm">
          <p className="text-sm text-amber-900 flex items-center gap-2">
            <Eye className="w-4 h-4 shrink-0" />
            <span>
              <strong>Modo administrador:</strong> está a ver esta solicitação
              como <strong>{request.clientName}</strong> a vê. Só leitura: aceitar
              e pagar ficam reservados ao cliente. Para testar como cliente, copie
              o link e abra-o numa janela anónima.
            </span>
          </p>
          <div className="flex gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyLink}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 cursor-pointer"
          >
            {copied ? "Link copiado" : "Copiar link do cliente"}
          </button>
          <Link
            href="/admin"
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 text-center shrink-0"
          >
            Voltar ao painel
          </Link>
          </div>
        </div>
      )}

      {/* Aviso visível onde quer que o utilizador esteja na página */}
      {acceptNotice && (
        <div
          role="alert"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,520px)] p-3.5 rounded-2xl bg-slate-900 text-white text-sm shadow-xl flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
          <span className="flex-1">{acceptNotice}</span>
          <button
            type="button"
            onClick={() => setAcceptNotice(null)}
            className="text-white/60 hover:text-white text-xs cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}
      {/* TOPO ESTILO PAINEL DO CLIENTE (PRINT 3) */}
      <div className="bg-white rounded-3xl border border-[#E6E4DD] shadow-xs overflow-hidden">
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-[#0F4C5C] text-white flex items-center justify-center shrink-0 shadow-xs">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                  {request.serviceItem.namePt}
                </h1>
                <span className="text-xs px-2 py-0.5 rounded-md bg-[#F8F7F4] border border-[#E6E4DD] font-semibold text-slate-700">
                  {request.country === "PT" ? "🇵🇹 Portugal" : "🇪🇸 Espanha"}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                {request.trackingCode} · {request.title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F8F7F4] border border-[#E6E4DD] text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#0E7C66]" /> Link copiado
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copiar link
                </>
              )}
            </button>
            <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#0F4C5C]/10 text-[#0F4C5C]">
              {STATUS_LABELS[request.status] ?? request.status}
            </span>
          </div>
        </div>

        {/* ABAS: Propostas | Detalhes | Andamento */}
        <div
          className={`grid ${request.order ? "grid-cols-4" : "grid-cols-3"} border-b border-slate-100 text-sm font-semibold`}
        >
          {request.order && (
            <button
              type="button"
              onClick={() => setActiveTab("conversa")}
              className={`py-3.5 flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
                activeTab === "conversa"
                  ? "border-[#0F4C5C] text-[#0F4C5C] bg-[#0F4C5C]/[0.02]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Conversa</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab("propostas")}
            className={`py-3.5 flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === "propostas"
                ? "border-[#0F4C5C] text-[#0F4C5C] bg-[#0F4C5C]/[0.02]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>Propostas</span>
            <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-[#D96B43] text-white">
              {request.proposals.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("detalhes")}
            className={`py-3.5 flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === "detalhes"
                ? "border-[#0F4C5C] text-[#0F4C5C] bg-[#0F4C5C]/[0.02]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Detalhes</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("andamento")}
            className={`py-3.5 flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === "andamento"
                ? "border-[#0F4C5C] text-[#0F4C5C] bg-[#0F4C5C]/[0.02]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Andamento</span>
          </button>
        </div>

        {/* CONTEÚDO DAS ABAS */}
        <div className="p-6 space-y-6">
          {activeTab === "conversa" && request.order && paymentReturn === "falhou" && request.order.paymentStatus === "PENDING" && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
              O pagamento com cartão não foi concluído. Pode tentar novamente ou escolher MB WAY / Multibanco.
            </div>
          )}

          {activeTab === "conversa" && request.order && (
            <PaymentPanel
              orderId={request.order.id}
              token={urlToken || request.trackingToken}
              trackingCode={request.trackingCode}
              readOnly={isAdminPreview}
              onPaid={() => fetchTracking({ codigo: urlCodigo, token: urlToken, email: urlEmail })}
            />
          )}

          {activeTab === "conversa" && request.order && (
            <OrderChat
              orderId={request.order.id}
              token={urlToken || request.trackingToken}
              readOnly={isAdminPreview}
            />
          )}

          {activeTab === "propostas" && (
            <div className="space-y-6">
              {request.proposals.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <Sparkles className="w-9 h-9 text-[#D96B43] mx-auto" />
                  <h2 className="text-lg font-bold text-slate-900">
                    O seu pedido já está visível a profissionais verificados
                  </h2>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Guarde este link para acompanhar novas propostas assim que
                    chegarem. Todos os preços são apresentados em euros com IVA
                    indicado.
                  </p>
                </div>
              ) : (
                <>
                  {/* CURADORIA / OPÇÃO RECOMENDADA (IGUAL AO PRINT 3) */}
                  {recommended && (
                    <div className="rounded-3xl border border-[#E6E4DD] bg-gradient-to-br from-[#F8F7F4] to-white p-5 sm:p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C5C] flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-[#D96B43]" />
                            Curadoria Inteligente Tratei
                          </p>
                          <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                            Opção Recomendada para o seu Pedido
                          </h2>
                          <p className="text-xs text-slate-500">
                            Avaliamos as {request.proposals.length} proposta(s)
                            para destacar a melhor alternativa verificada.
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-[#0E7C66] border border-emerald-200">
                          <ShieldCheck className="w-4 h-4" />
                          Pagamento 100% Protegido
                        </span>
                      </div>

                      <div className="rounded-2xl border-2 border-amber-300/80 bg-white p-5 space-y-4 shadow-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900">
                            <Award className="w-3.5 h-3.5" />
                            Mais Recomendado
                          </span>
                          {recommended.professionalProfile.verifiedBadge && (
                            <VerifiedBadge />
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 rounded-full bg-[#0F4C5C] text-white font-bold flex items-center justify-center text-sm shrink-0">
                            {recommended.professionalProfile.user.fullName
                              .split(" ")
                              .slice(0, 2)
                              .map((n) => n[0])
                              .join("")}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">
                              {recommended.professionalProfile.user.fullName}
                            </p>
                            <p className="text-xs text-slate-500">
                              {recommended.professionalProfile.headline ??
                                recommended.professionalProfile.city}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
                          <div>
                            <p className="text-slate-500 uppercase text-[10px] font-bold">
                              Valor Total (c/ IVA)
                            </p>
                            <p className="text-lg font-bold text-slate-900">
                              {formatCurrencyEUR(recommended.totalWithVatCents)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-slate-500 uppercase text-[10px] font-bold">
                              Prazo Estimado
                            </p>
                            <p className="text-sm font-bold text-slate-800 mt-1">
                              {recommended.deliveryDays} dia(s)
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAccept(recommended.id)}
                          disabled={!canAccept || acceptingId !== null}
                          className="w-full py-3 rounded-xl font-bold text-sm text-white bg-[#D96B43] hover:bg-[#C35A34] shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {acceptingId === recommended.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4" />
                          )}
                          {recommended.status === "ACCEPTED"
                            ? "Proposta aceite"
                            : isAdminPreview
                              ? "Só o cliente pode aceitar"
                              : "Aceitar Recomendado"}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TODAS AS PROPOSTAS */}
                  <div className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900">
                      Todas as Propostas ({request.proposals.length})
                    </h3>
                    <div className="space-y-3">
                      {request.proposals.map((prop) => {
                        const isRec = prop.id === recommended?.id;
                        return (
                          <div
                            key={prop.id}
                            className={`rounded-2xl border p-5 space-y-3 ${
                              isRec
                                ? "border-amber-300 bg-amber-50/20"
                                : "border-[#E6E4DD] bg-white"
                            }`}
                          >
                            {isRec && (
                              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                                ★ Escolha Recomendada Tratei
                              </div>
                            )}
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] font-bold flex items-center justify-center text-sm shrink-0">
                                  {prop.professionalProfile.user.fullName
                                    .split(" ")
                                    .slice(0, 2)
                                    .map((n) => n[0])
                                    .join("")}
                                </div>
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="font-bold text-slate-900">
                                      {prop.professionalProfile.user.fullName}
                                    </p>
                                    {prop.professionalProfile.verifiedBadge && (
                                      <VerifiedBadge />
                                    )}
                                  </div>
                                  <p className="text-xs text-slate-500">
                                    {prop.professionalProfile.headline ??
                                      prop.professionalProfile.city}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-lg font-bold text-[#0F4C5C]">
                                  {formatCurrencyEUR(prop.totalWithVatCents)}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {prop.professionalProfile.vatRegime ===
                                  "IVA_23"
                                    ? "IVA (23%) incluído"
                                    : "Isento de IVA (art.º 53.º)"}
                                </p>
                              </div>
                            </div>

                            <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed bg-[#F8F7F4] p-3.5 rounded-xl border border-slate-100">
                              {prop.scopeDescription}
                            </p>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                              <span className="text-xs text-slate-600 flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5 text-[#0F4C5C]" />
                                Entrega em{" "}
                                <strong>{prop.deliveryDays} dia(s)</strong>
                              </span>
                              <button
                                type="button"
                                onClick={() => handleAccept(prop.id)}
                                disabled={!canAccept || acceptingId !== null}
                                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0A3642] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                              >
                                {prop.status === "ACCEPTED"
                                  ? "✓ Aceite"
                                  : isAdminPreview && prop.status === "PENDING"
                                    ? "Só o cliente pode aceitar"
                                  : prop.status === "REJECTED"
                                    ? "Não selecionada"
                                    : acceptingId === prop.id
                                      ? "A aceitar..."
                                      : "Aceitar esta proposta"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "detalhes" && (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DD] space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Descrição enviada
                </p>
                <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {request.description}
                </p>
              </div>
              <div className="grid sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-slate-500">Orçamento de referência</p>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">
                    {request.budgetCents
                      ? formatCurrencyEUR(request.budgetCents)
                      : "A combinar"}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-slate-500">Data limite desejada</p>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">
                    {formatDatePT(request.desiredDeadlineAt)}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-slate-500">Publicado em</p>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">
                    {formatDateTimePT(request.createdAt)}
                  </p>
                </div>
              </div>
              {request.documents.length > 0 && (
                <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#0E7C66]" />
                  <span>
                    {request.documents.length} documento(s) anexado(s) e
                    guardado(s) cifrados (AES-256).
                  </span>
                </div>
              )}
            </div>
          )}

          {activeTab === "andamento" && (
            <div className="space-y-4 py-2">
              {steps.map((st, i) => (
                <div key={i} className="flex items-start gap-3.5">
                  <div
                    className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      st.done
                        ? "bg-[#0E7C66] text-white"
                        : "bg-slate-100 text-slate-400 border border-slate-200"
                    }`}
                  >
                    {st.done ? <Check className="w-4 h-4" /> : i + 1}
                  </div>
                  <div className="pt-0.5">
                    <p
                      className={`text-sm font-bold ${
                        st.done ? "text-slate-900" : "text-slate-400"
                      }`}
                    >
                      {st.label}
                    </p>
                    <p className="text-xs text-slate-500">{st.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AcompanharPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto p-12 text-center text-sm text-slate-500">
          A carregar acompanhamento...
        </div>
      }
    >
      <AcompanharContent />
    </Suspense>
  );
}
