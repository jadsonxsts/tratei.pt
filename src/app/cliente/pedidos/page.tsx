"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatCurrencyEUR, formatDatePT } from "@/lib/format";
import { VerifiedBadge } from "@/components/StatusBadge";
import { Sparkles, ClipboardList, Clock, FileText } from "lucide-react";

interface ProposalSummary {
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

interface ClientRequestRow {
  id: string;
  country: "PT" | "ES";
  title: string;
  description: string;
  urgency: string | null;
  budgetCents: number | null;
  status: string;
  createdAt: string;
  serviceItem: {
    namePt: string;
    categoryGroup: string;
  };
  proposals: ProposalSummary[];
  _count: {
    proposals: number;
  };
}

export default function ClientePedidosPage() {
  const router = useRouter();
  const [requests, setRequests] = useState<ClientRequestRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/requests")
      .then(async (res) => {
        if (res.status === 401) {
          router.push("/entrar");
          return;
        }
        const data = await res.json();
        setRequests(data.requests ?? []);
      })
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0E7C66]">
            Área do Cliente
          </p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">
            Os Meus Pedidos de Orçamento
          </h1>
          <p className="text-sm text-slate-600">
            Acompanhe os seus pedidos em Portugal e Espanha e compare propostas
            verificadas.
          </p>
        </div>
        <Link
          href="/pedir-orcamento"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-white bg-[#D96B43] hover:bg-[#C35A34] shadow-xs"
        >
          <Sparkles className="w-4 h-4" />
          Novo Pedido de Orçamento
        </Link>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-[#E6E4DD] p-12 text-center text-sm text-slate-500">
          A carregar pedidos...
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E6E4DD] p-12 text-center space-y-4">
          <div className="h-12 w-12 rounded-2xl bg-[#F8F7F4] text-[#0F4C5C] flex items-center justify-center mx-auto">
            <ClipboardList className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Ainda não tem pedidos publicados
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Descreva o serviço que precisa em Portugal ou Espanha e receba
            propostas de profissionais verificados.
          </p>
          <Link
            href="/pedir-orcamento"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-white bg-[#0F4C5C] hover:bg-[#0A3642]"
          >
            Pedir primeiro orçamento
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {requests.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-3xl border border-[#E6E4DD] p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-[#F8F7F4] border border-[#E6E4DD] text-xs font-semibold text-slate-800">
                    {req.country === "PT" ? "🇵🇹 Portugal" : "🇪🇸 Espanha"}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#0F4C5C]/10 text-xs font-semibold text-[#0F4C5C]">
                    {req.serviceItem.namePt}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-xs font-semibold text-emerald-800">
                    {req.status === "OPEN" ? "Aberto a propostas" : req.status}
                  </span>
                </div>
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {formatDatePT(req.createdAt)}
                </span>
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">{req.title}</h2>
                <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">
                  {req.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
                <div className="flex items-center gap-4">
                  <span>
                    Orçamento ref.:{" "}
                    <strong>
                      {req.budgetCents
                        ? formatCurrencyEUR(req.budgetCents)
                        : "A combinar"}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-[#0F4C5C]" />
                    <strong>{req._count.proposals}</strong> proposta(s) recebida(s)
                  </span>
                </div>
              </div>

              {/* Propostas recebidas */}
              {req.proposals && req.proposals.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Propostas Recebidas
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {req.proposals.map((prop) => (
                      <div
                        key={prop.id}
                        className="p-4 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DD] space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-slate-900 text-sm">
                              {prop.professionalProfile.user.fullName}
                            </p>
                            <p className="text-[11px] text-slate-500">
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

                        <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 text-xs">
                          <div>
                            <p className="font-bold text-[#0F4C5C] text-base">
                              {formatCurrencyEUR(prop.totalWithVatCents)}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {prop.professionalProfile.vatRegime === "IVA_23"
                                ? "IVA (23%) incluído"
                                : "Isento de IVA (art.º 53.º)"}
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-white border border-[#E6E4DD] font-semibold text-slate-700">
                            Prazo: {prop.deliveryDays} dia(s)
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
