"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StatusBadge, VerifiedBadge } from "@/components/StatusBadge";
import { formatDatePT } from "@/lib/format";
import { Shield, RefreshCw, ArrowRight, Users, Inbox, Banknote } from "lucide-react";
import type { ProfessionalStatus } from "@prisma/client";
import { AdminRequestsPanel } from "@/components/AdminRequestsPanel";
import { AdminPayoutsPanel } from "@/components/AdminPayoutsPanel";

interface AdminProfessionalRow {
  id: string;
  nif: string;
  city: string;
  status: ProfessionalStatus;
  verifiedBadge: boolean;
  kycStatus: string;
  submittedAt: string | null;
  nextRevalidationAt: string | null;
  user: {
    fullName: string;
    email: string;
  };
  categoryApprovals: Array<{
    categoryGroup: string;
    regulatoryBody: string | null;
    licenseNumber: string | null;
    insuranceExpiresAt: string | null;
  }>;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [rows, setRows] = useState<AdminProfessionalRow[]>([]);
  const [filter, setFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [revalidating, setRevalidating] = useState(false);
  const [cronResult, setCronResult] = useState<string | null>(null);
  const [view, setView] = useState<"profissionais" | "solicitacoes" | "repasses">(
    "profissionais"
  );

  async function load(statusFilter: string) {
    setLoading(true);
    const qs = statusFilter !== "ALL" ? `?status=${statusFilter}` : "";
    const res = await fetch(`/api/admin/professionals${qs}`);
    if (res.status === 401 || res.status === 403) {
      router.push("/entrar");
      return;
    }
    const data = await res.json();
    setRows(data.professionals ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function handleRunRevalidation() {
    setRevalidating(true);
    setCronResult(null);
    try {
      const res = await fetch("/api/cron/revalidate-professionals", {
        method: "POST",
      });
      const data = await res.json();
      setCronResult(
        `Verificação concluída: ${data.suspendedCount ?? 0} conta(s) suspensa(s) por expiração.`
      );
      load(filter);
    } finally {
      setRevalidating(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F4C5C] flex items-center gap-1.5">
            <Shield className="w-4 h-4" /> Painel de Administração · Tratei.pt
          </p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">
            {view === "profissionais"
              ? "Verificação Manual de Profissionais"
              : view === "solicitacoes"
                ? "Solicitações de Clientes"
                : "Repasses aos Profissionais"}
          </h1>
          <p className="text-sm text-slate-600">
            {view === "profissionais"
              ? "Valide cédulas na OA/OSAE/OCC, apólices de seguro e aprove ou suspenda contas."
              : view === "solicitacoes"
                ? "Acompanhe todos os pedidos e veja cada um exatamente como o cliente o vê."
                : "Pagamentos recebidos via EuPago, retenção de 15 dias após a confirmação e registo das transferências."}
          </p>
        </div>

        {view === "profissionais" && (
        <button
          onClick={handleRunRevalidation}
          disabled={revalidating}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-white border border-[#E6E4DD] text-slate-700 hover:border-[#0F4C5C] cursor-pointer"
        >
          <RefreshCw
            className={`w-4 h-4 ${revalidating ? "animate-spin" : ""}`}
          />
          Verificar expirações (Revalidação anual)
        </button>
        )}
      </div>

      {/* Separadores do painel */}
      <div className="inline-flex p-1 rounded-2xl bg-white border border-[#E6E4DD]">
        {[
          { key: "profissionais", label: "Profissionais", icon: Users },
          { key: "solicitacoes", label: "Solicitações", icon: Inbox },
          { key: "repasses", label: "Repasses", icon: Banknote },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setView(tab.key as typeof view)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              view === tab.key
                ? "bg-[#0F4C5C] text-white"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {view === "solicitacoes" ? (
        <AdminRequestsPanel />
      ) : view === "repasses" ? (
        <AdminPayoutsPanel />
      ) : (
      <>

      {cronResult && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
          {cronResult}
        </div>
      )}

      {/* Filtros de estado */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "ALL", label: "Todos" },
          { key: "PENDING", label: "Pendentes" },
          { key: "APPROVED", label: "Aprovados" },
          { key: "SUSPENDED", label: "Suspensos" },
          { key: "REJECTED", label: "Rejeitados" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              filter === tab.key
                ? "bg-[#0F4C5C] text-white"
                : "bg-white border border-[#E6E4DD] text-slate-700 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tabela */}
      <div className="bg-white rounded-2xl border border-[#E6E4DD] overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            A carregar profissionais...
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Nenhum profissional encontrado neste filtro.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F7F4] border-b border-[#E6E4DD] text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3.5 px-4">Profissional</th>
                  <th className="py-3.5 px-4">Categorias / Cédula</th>
                  <th className="py-3.5 px-4">KYC</th>
                  <th className="py-3.5 px-4">Estado</th>
                  <th className="py-3.5 px-4">Revalidação</th>
                  <th className="py-3.5 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-4 px-4">
                      <p className="font-semibold text-slate-900">
                        {p.user.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {p.user.email} · NIF {p.nif} · {p.city}
                      </p>
                    </td>
                    <td className="py-4 px-4 space-y-1">
                      {p.categoryApprovals.map((c, idx) => (
                        <div key={idx} className="text-xs text-slate-700">
                          <span className="font-semibold">
                            {c.categoryGroup === "A_FREE"
                              ? "Cat. A"
                              : c.categoryGroup === "B_LEGAL"
                                ? "Cat. B"
                                : "Cat. C"}
                          </span>
                          {c.regulatoryBody && (
                            <span className="text-slate-500">
                              {" "}
                              ({c.regulatoryBody} {c.licenseNumber})
                            </span>
                          )}
                        </div>
                      ))}
                    </td>
                    <td className="py-4 px-4 text-xs font-medium text-slate-700">
                      {p.kycStatus}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={p.status} />
                        {p.verifiedBadge && <VerifiedBadge />}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-600">
                      {formatDatePT(p.nextRevalidationAt)}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <Link
                        href={`/admin/profissionais/${p.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0F4C5C] bg-[#0F4C5C]/10 hover:bg-[#0F4C5C]/15"
                      >
                        Abrir ficha <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      </>
      )}
    </div>
  );
}
