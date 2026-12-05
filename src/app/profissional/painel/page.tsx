"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { EarningsPanel } from "@/components/EarningsPanel";
import { useRouter } from "next/navigation";
import { StatusBadge, VerifiedBadge } from "@/components/StatusBadge";
import {
  formatCurrencyEUR,
  formatDatePT,
  formatDateTimePT,
} from "@/lib/format";
import {
  Lock,
  ShieldAlert,
  FileText,
  Trash2,
  CalendarClock,
  CheckCircle2,
  Eye,
  Inbox,
  Send,
  Settings,
  BookOpen,
  Sparkles,
} from "lucide-react";
import type { ProfessionalStatus } from "@prisma/client";

interface MyProposalRow {
  id: string;
  totalWithVatCents: number;
  deliveryDays: number;
  status: string;
  createdAt: string;
  serviceRequest: {
    id: string;
    trackingCode: string | null;
    title: string;
    country: "PT" | "ES";
    serviceItem: { namePt: string };
  };
}

interface ProfileResponse {
  user: {
    fullName: string;
    email: string;
    emailVerifiedAt: string | null;
  };
  profile: {
    id: string;
    nif: string;
    city: string;
    headline: string | null;
    activityType: string | null;
    caeCode: string | null;
    vatRegime: "IVA_23" | "ISENTO_ART_53";
    status: ProfessionalStatus;
    verifiedBadge: boolean;
    kycStatus: string;
    nextRevalidationAt: string | null;
    suspensionReason: string | null;
    rejectedReason: string | null;
    categoryApprovals: Array<{
      id: string;
      categoryGroup: string;
      regulatoryBody: string | null;
      licenseNumber: string | null;
      licenseExpiresAt: string | null;
      insuranceInsurer: string | null;
      insuranceExpiresAt: string | null;
      status: ProfessionalStatus;
    }>;
    documents: Array<{
      id: string;
      kind: string;
      originalFileName: string;
      createdAt: string;
    }>;
    proposals: MyProposalRow[];
  } | null;
  acceptances: Array<{
    id: string;
    acceptedAt: string;
    legalDocumentVersion: {
      titlePt: string;
      version: string;
      needsLawyerReview: boolean;
    };
  }>;
}

interface OpenRequestItem {
  id: string;
  trackingCode?: string | null;
  country: "PT" | "ES";
  categoryGroup: string;
  title: string;
  description: string;
  budgetCents: number | null;
  createdAt: string;
  serviceItem: { namePt: string };
  myProposal: { id: string; totalWithVatCents: number } | null;
}

export default function ProfissionalPainelPage() {
  const router = useRouter();
  const [data, setData] = useState<ProfileResponse | null>(null);
  const [requests, setRequests] = useState<OpenRequestItem[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadData() {
    const res = await fetch("/api/professionals/me");
    if (res.status === 401) {
      router.push("/entrar");
      return;
    }
    const json: ProfileResponse = await res.json();
    setData(json);

    if (json.profile?.status === "APPROVED") {
      const reqRes = await fetch("/api/requests");
      if (reqRes.ok) {
        const reqJson = await reqRes.json();
        setRequests(reqJson.requests ?? []);
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleDeleteDoc(id: string) {
    if (!confirm("Eliminar este documento definitivamente (RGPD)?")) return;
    await fetch(`/api/documents/${id}`, { method: "DELETE" });
    loadData();
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-12 text-center text-sm text-slate-500">
        A carregar o seu painel...
      </div>
    );
  }

  if (!data?.profile) {
    return (
      <div className="max-w-2xl mx-auto my-14 px-4">
        <div className="bg-white rounded-3xl border border-[#E6E4DD] p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">
            Complete o seu cadastro profissional
          </h1>
          <p className="text-sm text-slate-600">
            Antes de aceder a solicitações de clientes, conclua o cadastro de
            verificação.
          </p>
          <Link
            href="/profissional/cadastro"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white bg-[#0F4C5C] hover:bg-[#0A3642]"
          >
            Iniciar cadastro obrigatório
          </Link>
        </div>
      </div>
    );
  }

  const { profile, user, acceptances } = data;
  const isApproved = profile.status === "APPROVED";
  const initials = user.fullName
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Título + Pílula de Taxa estilo Print 2 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Meu Painel</h1>
        <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#0F4C5C]/10 text-[#0F4C5C]">
          Comissão da Plataforma: 10% a 15%
        </span>
      </div>

      {/* GRID 2 COLUNAS ESTILO PRINT 2 */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* COLUNA PRINCIPAL (ESQUERDA - 8 COLS): NOVAS SOLICITAÇÕES */}
        <div className="lg:col-span-8 space-y-6">
          {profile.status === "APPROVED" && <EarningsPanel />}
          <section className="bg-white rounded-3xl border border-[#E6E4DD] p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#0F4C5C]" />
                <h2 className="text-lg font-bold text-slate-900">
                  Novas Solicitações
                </h2>
              </div>
              <Link
                href="/solicitacoes"
                className="text-xs font-semibold text-[#0F4C5C] hover:underline"
              >
                Ver todas
              </Link>
            </div>

            {!isApproved ? (
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                <ShieldAlert className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-1 text-sm text-amber-900">
                  <p className="font-bold">
                    Acesso a solicitações bloqueado até aprovação manual
                  </p>
                  <p className="text-xs">
                    Estado atual: <strong>{profile.status}</strong>.{" "}
                    {profile.rejectedReason &&
                      `Motivo: ${profile.rejectedReason} `}
                    {profile.suspensionReason &&
                      `Motivo: ${profile.suspensionReason} `}
                    Assim que a sua conta for aprovada pelo Administrador, as
                    novas solicitações das suas categorias aparecerão aqui.
                  </p>
                </div>
              </div>
            ) : requests.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Inbox className="w-9 h-9 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-700">
                  Nenhuma solicitação aberta nas suas categorias no momento
                </p>
                <p className="text-xs text-slate-500">
                  Assim que um cliente publicar um pedido compatível, ele
                  aparecerá aqui.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {requests.slice(0, 6).map((req, idx) => {
                  const code =
                    req.trackingCode ?? `TR${req.id.slice(-6).toUpperCase()}`;
                  const isHighlight = idx === 0 && !req.myProposal;

                  return (
                    <div
                      key={req.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isHighlight
                          ? "border-[#0E7C66]/40 bg-emerald-50/40"
                          : "border-[#E6E4DD] bg-[#F8F7F4]/50 hover:bg-white"
                      }`}
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#0F4C5C]">
                            {code}:
                          </span>
                          <p className="font-bold text-slate-900 text-sm truncate">
                            {req.title}
                          </p>
                        </div>
                        <p className="text-xs text-slate-500">
                          {req.serviceItem.namePt} ·{" "}
                          {req.country === "PT" ? "🇵🇹 Portugal" : "🇪🇸 Espanha"}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="px-2 py-0.5 rounded-md bg-white border border-[#E6E4DD] font-semibold text-slate-700">
                            {req.categoryGroup === "A_FREE"
                              ? "CAT. A"
                              : req.categoryGroup === "B_LEGAL"
                                ? "CAT. B"
                                : "CAT. C"}
                          </span>
                          <span className="text-slate-500">
                            {formatDatePT(req.createdAt)}
                          </span>
                          {isHighlight && (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#0E7C66]">
                              <Sparkles className="w-3 h-3" /> Ideal para si
                            </span>
                          )}
                          {req.myProposal && (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#0F4C5C]">
                              <CheckCircle2 className="w-3 h-3" /> Proposta
                              enviada
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Link
                          href={`/solicitacoes/${req.id}`}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white transition-colors ${
                            isHighlight
                              ? "bg-[#0E7C66] hover:bg-[#0B6352]"
                              : "bg-[#0F4C5C] hover:bg-[#0A3642]"
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Ver
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Categorias & Documentos Cifrados */}
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-[#E6E4DD] p-5 space-y-3">
              <h3 className="font-bold text-slate-900 text-sm">
                Categorias Habilitadas
              </h3>
              <div className="space-y-2.5">
                {profile.categoryApprovals.map((cat) => (
                  <div
                    key={cat.id}
                    className="p-3 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {cat.categoryGroup === "A_FREE"
                          ? "Cat. A — Livres"
                          : cat.categoryGroup === "B_LEGAL"
                            ? "Cat. B — Jurídicos"
                            : "Cat. C — Contabilidade"}
                      </span>
                      <StatusBadge status={cat.status} />
                    </div>
                    {cat.licenseNumber && (
                      <p className="text-slate-500">
                        {cat.regulatoryBody} {cat.licenseNumber} · Val.{" "}
                        {formatDatePT(cat.licenseExpiresAt)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E6E4DD] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-[#0E7C66]" /> Documentos
                  Cifrados
                </h3>
                <span className="text-[11px] text-slate-400">AES-256</span>
              </div>
              {profile.documents.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Nenhum documento carregado.
                </p>
              ) : (
                <ul className="space-y-2">
                  {profile.documents.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] text-xs"
                    >
                      <span className="truncate font-medium text-slate-700">
                        {doc.originalFileName}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={`/api/documents/${doc.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#0F4C5C] font-semibold hover:underline"
                        >
                          Ver
                        </a>
                        <button
                          onClick={() => handleDeleteDoc(doc.id)}
                          className="text-rose-600 cursor-pointer"
                          title="Eliminar (RGPD)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Registo de Aceites Legais */}
          <div className="bg-white rounded-2xl border border-[#E6E4DD] p-5 space-y-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#0F4C5C]" /> Aceites Legais
              Registados ({acceptances.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Documento</th>
                    <th className="py-2 pr-3">Versão</th>
                    <th className="py-2">Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {acceptances.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2 pr-3 font-medium text-slate-800">
                        {a.legalDocumentVersion.titlePt}
                      </td>
                      <td className="py-2 pr-3 font-mono text-slate-500">
                        {a.legalDocumentVersion.version}
                      </td>
                      <td className="py-2 text-slate-500">
                        {formatDateTimePT(a.acceptedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* COLUNA LATERAL (DIREITA - 4 COLS): PERFIL + MINHAS PROPOSTAS (IGUAL PRINT 2) */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Cartão de Perfil */}
          <div className="bg-white rounded-3xl border border-[#E6E4DD] p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-[#0F4C5C] text-white font-bold flex items-center justify-center text-base shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-slate-900 truncate">
                  {user.fullName}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {profile.city} · NIF {profile.nif}
                </p>
              </div>
            </div>

            {isApproved ? (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#0E7C66] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Perfil Verificado
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#0E7C66] text-white text-[10px] font-bold">
                  Apto a Propostas
                </span>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <StatusBadge status={profile.status} />
                {profile.verifiedBadge && <VerifiedBadge />}
              </div>
            )}

            {profile.nextRevalidationAt && (
              <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-[#0F4C5C]" />
                Revalidação anual: {formatDatePT(profile.nextRevalidationAt)}
              </p>
            )}

            <Link
              href="/profissional/cadastro"
              className="w-full py-2.5 rounded-xl font-semibold text-xs text-white bg-[#0F4C5C] hover:bg-[#0A3642] flex items-center justify-center gap-1.5 transition-colors"
            >
              <Settings className="w-3.5 h-3.5" />
              Gerenciar Perfil
            </Link>
          </div>

          {/* Cartão Minhas Propostas */}
          <div className="bg-white rounded-3xl border border-[#E6E4DD] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Send className="w-4 h-4 text-[#D96B43]" />
                Minhas Propostas ({profile.proposals?.length ?? 0})
              </h3>
            </div>

            {!profile.proposals || profile.proposals.length === 0 ? (
              <p className="text-xs text-slate-500 py-3 text-center">
                Ainda não enviou nenhuma proposta.
              </p>
            ) : (
              <div className="space-y-2.5">
                {profile.proposals.map((prop) => {
                  const code =
                    prop.serviceRequest.trackingCode ??
                    `TR${prop.serviceRequest.id.slice(-6).toUpperCase()}`;
                  return (
                    <Link
                      key={prop.id}
                      href={`/solicitacoes/${prop.serviceRequest.id}`}
                      className="block p-3.5 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DD] hover:border-[#0F4C5C]/40 transition-colors space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-slate-900 text-xs line-clamp-1">
                          {prop.serviceRequest.title}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                            prop.status === "ACCEPTED"
                              ? "bg-emerald-100 text-emerald-900"
                              : prop.status === "REJECTED"
                                ? "bg-slate-200 text-slate-600"
                                : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          {prop.status === "PENDING"
                            ? "AGUARDANDO"
                            : prop.status === "ACCEPTED"
                              ? "ACEITE · ABRIR CHAT"
                              : prop.status === "REJECTED"
                                ? "NÃO SELECIONADA"
                                : prop.status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-mono">{code}</span>
                        <span className="font-bold text-[#0F4C5C]">
                          {formatCurrencyEUR(prop.totalWithVatCents)}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
