"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { OrderChat } from "@/components/OrderChat";
import { useParams, useRouter } from "next/navigation";
import {
  calculatePriceWithVat,
  formatCurrencyEUR,
  formatDatePT,
  formatDateTimePT,
} from "@/lib/format";
import { VerifiedBadge } from "@/components/StatusBadge";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Euro,
  Lock,
  Send,
  AlertCircle,
} from "lucide-react";

interface ProposalItem {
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
    verifiedBadge: boolean;
    vatRegime: string;
    city: string;
    user: { fullName: string };
  };
}

interface RequestDetailResponse {
  request: {
    id: string;
    country: "PT" | "ES";
    categoryGroup: string;
    title: string;
    description: string;
    urgency: string | null;
    desiredDeadlineAt: string | null;
    budgetCents: number | null;
    status: string;
    createdAt: string;
    clientFirstName: string;
    serviceItem: {
      namePt: string;
      descriptionPt: string;
    };
    documents: Array<{
      id: string;
      originalFileName: string;
      createdAt: string;
    }>;
    documentCount: number;
    proposals: ProposalItem[];
  };
  viewer: {
    isOwner: boolean;
    isAdmin: boolean;
    canSubmitProposal: boolean;
    professionalVatRegime: "IVA_23" | "ISENTO_ART_53";
    myProposal: ProposalItem | null;
    orderId: string | null;
  };
}

const URGENCY_LABELS: Record<string, string> = {
  URGENTE: "Urgente (2–3 dias)",
  ESTA_SEMANA: "Esta semana",
  ESTE_MES: "Este mês",
  FLEXIVEL: "Flexível",
};

export default function SolicitacaoDetalhePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<RequestDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form proposta
  const [priceEur, setPriceEur] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("5");
  const [scopeDescription, setScopeDescription] = useState("");
  const [sending, setSending] = useState(false);
  const [proposalError, setProposalError] = useState<string | null>(null);
  const [proposalSuccess, setProposalSuccess] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/requests/${params.id}`);
    if (res.status === 401) {
      router.push("/entrar");
      return;
    }
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Não foi possível carregar esta solicitação.");
      setLoading(false);
      return;
    }
    setData(json);
    if (json.request.budgetCents && !priceEur) {
      setPriceEur(String(Math.round(json.request.budgetCents / 100)));
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  async function handleSubmitProposal(e: React.FormEvent) {
    e.preventDefault();
    setProposalError(null);
    setProposalSuccess(null);
    setSending(true);
    try {
      const res = await fetch(`/api/requests/${params.id}/proposals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          priceEur: Number(priceEur),
          deliveryDays: Number(deliveryDays),
          scopeDescription,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setProposalError(json.error ?? "Erro ao enviar proposta.");
        return;
      }
      setProposalSuccess("Proposta enviada com sucesso!");
      await load();
    } catch {
      setProposalError("Erro de rede ao enviar proposta.");
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center text-sm text-slate-500">
        A carregar detalhes da solicitação...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-2xl mx-auto my-12 px-4">
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-600 mx-auto" />
          <p className="text-sm font-semibold text-rose-900">
            {error ?? "Solicitação não encontrada."}
          </p>
          <Link
            href="/solicitacoes"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F4C5C] underline"
          >
            ← Voltar às solicitações
          </Link>
        </div>
      </div>
    );
  }

  const { request, viewer } = data;
  const previewCalc =
    Number(priceEur) > 0
      ? calculatePriceWithVat(
          Math.round(Number(priceEur) * 100),
          viewer.professionalVatRegime
        )
      : null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <Link
        href="/solicitacoes"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0F4C5C]"
      >
        <ArrowLeft className="w-4 h-4" /> Voltar às solicitações
      </Link>

      {/* Cartão de Detalhes Completos */}
      <div className="bg-white rounded-3xl border border-[#E6E4DD] p-6 sm:p-8 space-y-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-lg bg-[#F8F7F4] border border-[#E6E4DD] text-xs font-bold text-slate-800">
              {request.country === "PT" ? "🇵🇹 Portugal" : "🇪🇸 Espanha"}
            </span>
            <span className="px-3 py-1 rounded-lg bg-[#0F4C5C]/10 text-xs font-bold text-[#0F4C5C]">
              {request.serviceItem.namePt}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-xs font-semibold text-emerald-800">
              {request.status === "OPEN" ? "Aberto a propostas" : request.status}
            </span>
          </div>
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {formatDateTimePT(request.createdAt)}
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {request.title}
          </h1>
          <p className="text-xs text-slate-500">
            Solicitado por <strong>{request.clientFirstName}</strong> ·{" "}
            {request.categoryGroup === "A_FREE"
              ? "Categoria A (Serviços Livres)"
              : request.categoryGroup === "B_LEGAL"
                ? "Categoria B (Jurídicos — OA/OSAE)"
                : "Categoria C (Contabilidade — OCC)"}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DD] space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Descrição detalhada do pedido
          </p>
          <p className="text-sm sm:text-base text-slate-800 whitespace-pre-wrap leading-relaxed">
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
            <p className="text-slate-500">Urgência</p>
            <p className="font-bold text-slate-900 text-sm mt-0.5">
              {request.urgency
                ? URGENCY_LABELS[request.urgency] ?? request.urgency
                : "Não especificada"}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <p className="text-slate-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Data limite desejada
            </p>
            <p className="font-bold text-slate-900 text-sm mt-0.5">
              {formatDatePT(request.desiredDeadlineAt)}
            </p>
          </div>
        </div>

        {/* Documentos (visíveis ao autor/admin) */}
        {request.documents.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#0E7C66]" />
              Documentos anexados (cifrados AES-256)
            </p>
            <div className="flex flex-wrap gap-2">
              {request.documents.map((doc) => (
                <a
                  key={doc.id}
                  href={`/api/documents/${doc.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8F7F4] border border-[#E6E4DD] text-xs font-semibold text-[#0F4C5C] hover:underline"
                >
                  {doc.originalFileName}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* SECÇÃO DE PROPOSTAS RECEBIDAS (para o autor do pedido ou Admin) */}
      {(viewer.isOwner || viewer.isAdmin) && (
        <div className="bg-white rounded-3xl border border-[#E6E4DD] p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Propostas Recebidas ({request.proposals.length})
          </h2>

          {request.proposals.length === 0 ? (
            <p className="text-sm text-slate-500">
              Ainda não foram enviadas propostas para esta solicitação. Assim
              que um profissional verificado responder, a proposta aparecerá
              aqui.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {request.proposals.map((prop) => (
                <div
                  key={prop.id}
                  className="p-5 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DD] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900">
                        {prop.professionalProfile.user.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {prop.professionalProfile.headline ??
                          prop.professionalProfile.city}
                      </p>
                    </div>
                    {prop.professionalProfile.verifiedBadge && (
                      <VerifiedBadge />
                    )}
                  </div>

                  <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {prop.scopeDescription}
                  </p>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200/70">
                    <div>
                      <p className="font-bold text-[#0F4C5C] text-lg">
                        {formatCurrencyEUR(prop.totalWithVatCents)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {prop.professionalProfile.vatRegime === "IVA_23"
                          ? "Inclui IVA (23%)"
                          : "Isento de IVA (art.º 53.º)"}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-lg bg-white border border-[#E6E4DD] text-xs font-semibold text-slate-700">
                      Prazo: {prop.deliveryDays} dia(s)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CHAT E ENTREGA (proposta aceite) */}
      {viewer.orderId && (
        <div className="bg-white rounded-3xl border border-[#E6E4DD] p-5 sm:p-7 space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0E7C66]">
              {viewer.isAdmin ? "Pedido contratado" : "Proposta aceite"}
            </p>
            <h2 className="text-xl font-bold text-slate-900">Conversa e entrega</h2>
          </div>
          <OrderChat orderId={viewer.orderId} readOnly={viewer.isAdmin} />
        </div>
      )}

      {/* SECÇÃO DE ENVIO DE PROPOSTA (para Profissional aprovado na categoria) */}
      {viewer.canSubmitProposal && (
        <div className="bg-white rounded-3xl border border-[#E6E4DD] p-6 sm:p-8 space-y-5">
          {viewer.myProposal ? (
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
              <p className="font-bold text-emerald-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-5 h-5 text-[#0E7C66]" />A sua
                proposta já foi enviada ao cliente
              </p>
              <p className="text-sm text-emerald-900">
                Valor total:{" "}
                <strong>
                  {formatCurrencyEUR(viewer.myProposal.totalWithVatCents)}
                </strong>{" "}
                · Prazo: <strong>{viewer.myProposal.deliveryDays} dia(s)</strong>
              </p>
              <p className="text-xs text-emerald-800 whitespace-pre-wrap">
                {viewer.myProposal.scopeDescription}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmitProposal} className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900">
                Enviar Proposta para esta Solicitação
              </h2>

              {proposalError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
                  {proposalError}
                </div>
              )}
              {proposalSuccess && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
                  {proposalSuccess}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Honorários base (sem IVA, em € EUR) *
                  </label>
                  <div className="relative">
                    <Euro className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      required
                      min="1"
                      step="1"
                      value={priceEur}
                      onChange={(e) => setPriceEur(e.target.value)}
                      placeholder="Ex.: 150"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Prazo estimado de entrega (dias) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="365"
                    value={deliveryDays}
                    onChange={(e) => setDeliveryDays(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {previewCalc && (
                <div className="p-3.5 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                  <span>{previewCalc.vatLabel}</span>
                  <span className="font-bold text-[#0F4C5C] text-sm">
                    Total para o cliente:{" "}
                    {formatCurrencyEUR(previewCalc.totalCents)}
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  O que está incluído na sua proposta *
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={15}
                  value={scopeDescription}
                  onChange={(e) => setScopeDescription(e.target.value)}
                  placeholder="Explique as etapas incluídas e o que será entregue. Não inclua telefone, email ou links externos nem promessas de aprovação garantida."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm text-white bg-[#D96B43] hover:bg-[#C35A34] disabled:opacity-60 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {sending ? "A enviar proposta..." : "Enviar Proposta"}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
