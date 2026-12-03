"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { StatusBadge, VerifiedBadge } from "@/components/StatusBadge";
import { formatDatePT, formatDateTimePT } from "@/lib/format";
import { PUBLIC_REGISTRY_URLS } from "@/lib/constants";
import {
  ArrowLeft,
  ExternalLink,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  FileText,
} from "lucide-react";
import type { ProfessionalStatus, RegulatoryBody } from "@prisma/client";

interface ProfessionalDetail {
  id: string;
  nif: string;
  phone: string;
  addressLine: string;
  postalCode: string;
  city: string;
  kycStatus: string;
  kycProvider: string | null;
  kycExternalId: string | null;
  activityType: string | null;
  companyName: string | null;
  caeCode: string | null;
  vatRegime: string;
  headline: string | null;
  bio: string | null;
  portfolioUrl: string | null;
  status: ProfessionalStatus;
  verifiedBadge: boolean;
  nextRevalidationAt: string | null;
  user: {
    fullName: string;
    email: string;
    emailVerifiedAt: string | null;
    legalAcceptances: Array<{
      id: string;
      acceptedAt: string;
      ipAddress: string | null;
      legalDocumentVersion: {
        titlePt: string;
        version: string;
        needsLawyerReview: boolean;
      };
    }>;
  };
  categoryApprovals: Array<{
    id: string;
    categoryGroup: string;
    regulatoryBody: RegulatoryBody | null;
    licenseNumber: string | null;
    licenseExpiresAt: string | null;
    insuranceInsurer: string | null;
    insurancePolicyNumber: string | null;
    insuranceExpiresAt: string | null;
    status: ProfessionalStatus;
  }>;
  documents: Array<{
    id: string;
    kind: string;
    originalFileName: string;
    createdAt: string;
  }>;
  reviewLogs: Array<{
    id: string;
    previousStatus: string;
    newStatus: string;
    reason: string | null;
    createdAt: string;
    adminUser: { fullName: string };
  }>;
}

export default function AdminProfissionalDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [profile, setProfile] = useState<ProfessionalDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [reason, setReason] = useState("");
  const [checklist, setChecklist] = useState({
    identityKycChecked: false,
    activityProofChecked: false,
    licensePublicRegistryChecked: false,
    insuranceValidityChecked: false,
    legalAcceptancesChecked: false,
  });

  async function load() {
    const res = await fetch(`/api/admin/professionals/${params.id}`);
    if (res.status === 401 || res.status === 403) {
      router.push("/entrar");
      return;
    }
    const data = await res.json();
    setProfile(data.profile ?? null);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  async function handleDecision(decision: "APPROVE" | "REJECT" | "SUSPEND") {
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/professionals/${params.id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          reason: reason || undefined,
          checklist,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Erro ao registar decisão.");
        return;
      }
      setMessage(data.message);
      setReason("");
      load();
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-12 text-center text-sm text-slate-500">
        A carregar ficha do profissional...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-5xl mx-auto p-12 text-center text-sm text-slate-500">
        Profissional não encontrado.
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F4C5C]"
      >
        <ArrowLeft className="w-4 h-4" /> Voltar à lista
      </Link>

      <div className="bg-white rounded-2xl border border-[#E6E4DD] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">
              {profile.user.fullName}
            </h1>
            <StatusBadge status={profile.status} />
            {profile.verifiedBadge && <VerifiedBadge />}
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {profile.user.email} · NIF {profile.nif} · {profile.phone}
          </p>
          <p className="text-xs text-slate-500">
            {profile.addressLine}, {profile.postalCode} {profile.city}
          </p>
        </div>
        <div className="text-xs text-slate-600 space-y-1 text-right">
          <p>
            Atividade:{" "}
            <strong>{profile.activityType ?? "Não aplicável (Cat. A)"}</strong>
            {profile.caeCode ? ` (CAE ${profile.caeCode})` : ""}
          </p>
          {profile.companyName && <p>Sociedade: {profile.companyName}</p>}
          <p>
            KYC: <strong>{profile.kycStatus}</strong> ({profile.kycProvider ?? "—"})
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}
      {message && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {message}
        </div>
      )}

      {/* Categorias, Cédula & Registo Público */}
      <div className="bg-white rounded-2xl border border-[#E6E4DD] p-6 space-y-4">
        <h2 className="font-bold text-slate-900">
          Verificação de Categorias, Cédula e Seguro RC
        </h2>
        {profile.categoryApprovals.map((cat) => {
          const registryInfo = cat.regulatoryBody
            ? PUBLIC_REGISTRY_URLS[cat.regulatoryBody]
            : null;
          return (
            <div
              key={cat.id}
              className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] space-y-2 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-900">
                  {cat.categoryGroup === "A_FREE"
                    ? "Categoria A — Serviços Livres"
                    : cat.categoryGroup === "B_LEGAL"
                      ? "Categoria B — Serviços Jurídicos"
                      : "Categoria C — Contabilidade"}
                </span>
                {registryInfo && (
                  <a
                    href={registryInfo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C5C] bg-white px-3 py-1.5 rounded-lg border border-[#0F4C5C]/25 hover:bg-[#0F4C5C]/5"
                  >
                    Consultar {registryInfo.name}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              {cat.regulatoryBody && (
                <div className="grid sm:grid-cols-3 gap-2 text-xs text-slate-700 pt-1">
                  <div>
                    Ordem: <strong>{cat.regulatoryBody}</strong>
                  </div>
                  <div>
                    Cédula / Inscrição: <strong>{cat.licenseNumber}</strong>
                  </div>
                  <div>
                    Validade cédula:{" "}
                    <strong>{formatDatePT(cat.licenseExpiresAt)}</strong>
                  </div>
                  <div>
                    Seguradora: <strong>{cat.insuranceInsurer}</strong>
                  </div>
                  <div>
                    Apólice: <strong>{cat.insurancePolicyNumber}</strong>
                  </div>
                  <div>
                    Validade seguro:{" "}
                    <strong>{formatDatePT(cat.insuranceExpiresAt)}</strong>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Documentos cifrados + Aceites legais */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#E6E4DD] p-6 space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-1.5">
            <Lock className="w-4 h-4 text-[#0E7C66]" /> Comprovativos Cifrados
          </h2>
          {profile.documents.length === 0 ? (
            <p className="text-xs text-slate-500">Sem documentos anexados.</p>
          ) : (
            <ul className="space-y-2">
              {profile.documents.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-800">
                      {d.originalFileName}
                    </p>
                    <p className="text-slate-500">{d.kind}</p>
                  </div>
                  <a
                    href={`/api/documents/${d.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[#0F4C5C] underline"
                  >
                    Abrir
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#E6E4DD] p-6 space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-[#0F4C5C]" /> Aceites Legais (
            {profile.user.legalAcceptances.length})
          </h2>
          <ul className="space-y-2 text-xs">
            {profile.user.legalAcceptances.map((a) => (
              <li
                key={a.id}
                className="p-2.5 rounded-lg bg-[#F8F7F4] border border-[#E6E4DD]"
              >
                <p className="font-semibold text-slate-800">
                  {a.legalDocumentVersion.titlePt} (v
                  {a.legalDocumentVersion.version})
                </p>
                <p className="text-slate-500">
                  Aceite em {formatDateTimePT(a.acceptedAt)} · IP{" "}
                  {a.ipAddress ?? "—"}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Decisão Manual do Administrador */}
      <div className="bg-white rounded-2xl border-2 border-[#0F4C5C]/20 p-6 space-y-4">
        <h2 className="font-bold text-slate-900">
          Decisão Manual do Administrador
        </h2>

        <div className="grid sm:grid-cols-2 gap-2.5 text-sm">
          {[
            {
              key: "identityKycChecked",
              label: "Identidade (NIF + KYC) verificada",
            },
            {
              key: "activityProofChecked",
              label: "Comprovativo de atividade (ENI/Sociedade) válido",
            },
            {
              key: "licensePublicRegistryChecked",
              label: "Cédula verificada no registo público (OA/OSAE/OCC)",
            },
            {
              key: "insuranceValidityChecked",
              label: "Seguro de responsabilidade civil válido",
            },
            {
              key: "legalAcceptancesChecked",
              label: "Todos os 5 termos legais aceites",
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center gap-2 cursor-pointer text-slate-700"
            >
              <input
                type="checkbox"
                checked={checklist[item.key as keyof typeof checklist]}
                onChange={(e) =>
                  setChecklist((prev) => ({
                    ...prev,
                    [item.key]: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#0F4C5C]"
              />
              {item.label}
            </label>
          ))}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Motivo / Notas internas (obrigatório para rejeitar ou suspender)
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ex.: Cédula OA confirmada no portal público; apólice válida até 2027."
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            disabled={submitting}
            onClick={() => handleDecision("APPROVE")}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#0E7C66] hover:bg-[#0B6352] disabled:opacity-60 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            Aprovar e ativar selo verificado
          </button>
          <button
            disabled={submitting}
            onClick={() => handleDecision("SUSPEND")}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold text-orange-900 bg-orange-100 hover:bg-orange-200 disabled:opacity-60 cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4" />
            Suspender conta
          </button>
          <button
            disabled={submitting}
            onClick={() => handleDecision("REJECT")}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold text-rose-900 bg-rose-100 hover:bg-rose-200 disabled:opacity-60 cursor-pointer"
          >
            <XCircle className="w-4 h-4" />
            Rejeitar cadastro
          </button>
        </div>
      </div>

      {/* Histórico de Revisões */}
      {profile.reviewLogs.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#E6E4DD] p-6 space-y-3">
          <h2 className="font-bold text-slate-900">Histórico de Decisões</h2>
          <ul className="space-y-2 text-xs">
            {profile.reviewLogs.map((log) => (
              <li
                key={log.id}
                className="p-3 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD]"
              >
                <strong>{log.previousStatus}</strong> →{" "}
                <strong>{log.newStatus}</strong> por{" "}
                <strong>{log.adminUser.fullName}</strong> em{" "}
                {formatDateTimePT(log.createdAt)}
                {log.reason && <p className="text-slate-600 mt-1">{log.reason}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
