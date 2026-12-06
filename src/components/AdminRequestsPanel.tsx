"use client";

import React, { useEffect, useState } from "react";
import { Eye, Flag, Loader2 } from "lucide-react";
import { formatDatePT } from "@/lib/format";
import { getAreaForItem, SERVICE_AREAS, type ServiceAreaId } from "@/lib/service-areas";

type CategoryGroup = "A_FREE" | "B_LEGAL" | "C_ACCOUNTING";

interface AdminRequestRow {
  id: string;
  trackingCode: string | null;
  country: "PT" | "ES";
  categoryGroup: CategoryGroup;
  title: string;
  status: string;
  urgency: string | null;
  moderationFlagged: boolean;
  contactWhatsapp: string | null;
  createdAt: string;
  serviceItem: { slug: string; namePt: string };
  client: { fullName: string; email: string };
  _count: { proposals: number };
}

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  OPEN: { label: "Aberta", cls: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  PROPOSAL_ACCEPTED: { label: "Proposta aceite", cls: "bg-sky-50 text-sky-800 border-sky-200" },
  IN_PROGRESS: { label: "Em curso", cls: "bg-sky-50 text-sky-800 border-sky-200" },
  DELIVERED: { label: "Entregue", cls: "bg-violet-50 text-violet-800 border-violet-200" },
  COMPLETED: { label: "Concluída", cls: "bg-slate-100 text-slate-700 border-slate-200" },
  DISPUTED: { label: "Em disputa", cls: "bg-red-50 text-red-800 border-red-200" },
  CANCELLED: { label: "Cancelada", cls: "bg-slate-100 text-slate-500 border-slate-200" },
};

export function AdminRequestsPanel() {
  const [rows, setRows] = useState<AdminRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [area, setArea] = useState<"ALL" | ServiceAreaId>("ALL");
  const [openingId, setOpeningId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/requests");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Erro ao carregar.");
        setRows(data.requests ?? []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Erro ao carregar.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function viewAsClient(id: string) {
    // Abre a janela já no clique (evita bloqueio de pop-ups) e navega depois.
    const win = window.open("about:blank", "_blank");
    setOpeningId(id);
    try {
      const res = await fetch(`/api/admin/requests/${id}/view-as-client`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Não foi possível abrir.");
      if (win) {
        win.opener = null;
        win.location.href = data.url;
      } else {
        window.location.href = data.url;
      }
    } catch (e) {
      win?.close();
      setError(e instanceof Error ? e.message : "Não foi possível abrir.");
    } finally {
      setOpeningId(null);
    }
  }

  const filtered = rows.filter(
    (r) =>
      area === "ALL" ||
      getAreaForItem({ slug: r.serviceItem.slug, categoryGroup: r.categoryGroup }).id === area
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[{ id: "ALL", name: "Todas" }, ...SERVICE_AREAS].map((a) => {
          const count =
            a.id === "ALL"
              ? rows.length
              : rows.filter(
                  (r) =>
                    getAreaForItem({ slug: r.serviceItem.slug, categoryGroup: r.categoryGroup }).id === a.id
                ).length;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => setArea(a.id as typeof area)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                area === a.id
                  ? "bg-[#0F4C5C] text-white"
                  : "bg-white border border-[#E6E4DD] text-slate-700 hover:bg-slate-50"
              }`}
            >
              {a.name} <span className="opacity-60">({count})</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#E6E4DD] overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">A carregar solicitações...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Nenhuma solicitação nesta área.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F7F4] border-b border-[#E6E4DD] text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3.5 px-4">Solicitação</th>
                  <th className="py-3.5 px-4">Área / Serviço</th>
                  <th className="py-3.5 px-4">Cliente</th>
                  <th className="py-3.5 px-4">Estado</th>
                  <th className="py-3.5 px-4 text-center">Propostas</th>
                  <th className="py-3.5 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r) => {
                  const a = getAreaForItem({ slug: r.serviceItem.slug, categoryGroup: r.categoryGroup });
                  const st = STATUS_LABELS[r.status] ?? { label: r.status, cls: "bg-slate-100 text-slate-700 border-slate-200" };
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-4 px-4 max-w-xs">
                        <p className="font-semibold text-slate-900 line-clamp-1">{r.title}</p>
                        <p className="text-xs text-slate-500 font-mono">
                          {r.trackingCode ?? r.id.slice(-8)} · {r.country === "PT" ? "🇵🇹" : "🇪🇸"} · {formatDatePT(r.createdAt)}
                        </p>
                        {r.moderationFlagged && (
                          <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-red-700">
                            <Flag className="w-3 h-3" /> Sinalizada pela moderação
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className="inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold"
                          style={{ color: a.accent, backgroundColor: `${a.accent}14` }}
                        >
                          {a.name}
                        </span>
                        <p className="text-xs text-slate-600 mt-1">{r.serviceItem.namePt}</p>
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-sm text-slate-900">{r.client.fullName}</p>
                        <p className="text-xs text-slate-500">{r.client.email}</p>
                        {r.contactWhatsapp && (
                          <a
                            href={`https://wa.me/${r.contactWhatsapp.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-[#0E7C66] hover:underline"
                          >
                            WhatsApp {r.contactWhatsapp}
                          </a>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-block px-2 py-0.5 rounded-md border text-[11px] font-semibold ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center font-semibold text-slate-700">
                        {r._count.proposals}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => viewAsClient(r.id)}
                          disabled={openingId === r.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0A3642] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                        >
                          {openingId === r.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                          Ver como cliente
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-[11px] text-slate-500">
        Cada abertura em modo cliente fica registada no registo de auditoria (ADMIN_VIEW_AS_CLIENT).
      </p>
    </div>
  );
}
