"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  Upload,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Lock,
  Building2,
  UserCheck,
  Scale,
  Info,
} from "lucide-react";

type CategoryGroup = "A_FREE" | "B_LEGAL" | "C_ACCOUNTING";

interface LegalDoc {
  id: string;
  type: string;
  version: string;
  titlePt: string;
  contentPt: string;
  needsLawyerReview: boolean;
}

interface UploadedDoc {
  id: string;
  kind: string;
  originalFileName: string;
  sizeBytes: number;
}

interface CategoryConfig {
  enabled: boolean;
  regulatoryBody: "OA" | "OSAE" | "OCC" | "";
  licenseNumber: string;
  licenseExpiresAt: string;
  insuranceInsurer: string;
  insurancePolicyNumber: string;
  insuranceExpiresAt: string;
}

export default function ProfissionalCadastroPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState<string | null>(null);

  const [emailVerified, setEmailVerified] = useState(false);
  const [legalDocs, setLegalDocs] = useState<LegalDoc[]>([]);
  const [acceptedIds, setAcceptedIds] = useState<string[]>([]);
  const [uploadedDocs, setUploadedDocs] = useState<UploadedDoc[]>([]);
  const [uploadingKind, setUploadingKind] = useState<string | null>(null);

  // Identidade + KYC
  const [nif, setNif] = useState("");
  const [phone, setPhone] = useState("+351 ");
  const [addressLine, setAddressLine] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [city, setCity] = useState("");
  const [kycStatus, setKycStatus] = useState("NOT_STARTED");
  const [kycExternalId, setKycExternalId] = useState<string | null>(null);
  const [verifyingKyc, setVerifyingKyc] = useState(false);

  // Perfil público
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");

  // Atividade fiscal (apenas para categorias B e C)
  const [activityType, setActivityType] = useState<"ENI" | "SOCIEDADE">("ENI");
  const [companyName, setCompanyName] = useState("");
  const [caeCode, setCaeCode] = useState("");
  const [vatRegime, setVatRegime] = useState<"IVA_23" | "ISENTO_ART_53">("IVA_23");

  // Categorias A / B / C
  const [categories, setCategories] = useState<Record<CategoryGroup, CategoryConfig>>({
    A_FREE: {
      enabled: true,
      regulatoryBody: "",
      licenseNumber: "",
      licenseExpiresAt: "",
      insuranceInsurer: "",
      insurancePolicyNumber: "",
      insuranceExpiresAt: "",
    },
    B_LEGAL: {
      enabled: false,
      regulatoryBody: "OA",
      licenseNumber: "",
      licenseExpiresAt: "",
      insuranceInsurer: "",
      insurancePolicyNumber: "",
      insuranceExpiresAt: "",
    },
    C_ACCOUNTING: {
      enabled: false,
      regulatoryBody: "OCC",
      licenseNumber: "",
      licenseExpiresAt: "",
      insuranceInsurer: "",
      insurancePolicyNumber: "",
      insuranceExpiresAt: "",
    },
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/professionals/me"),
      fetch("/api/legal/documents"),
    ])
      .then(async ([meRes, legalRes]) => {
        if (meRes.status === 401) {
          router.push("/entrar");
          return;
        }
        const meData = await meRes.json();
        const legalData = await legalRes.json();

        setEmailVerified(Boolean(meData.user?.emailVerifiedAt));
        setLegalDocs(legalData.documents ?? []);

        if (meData.acceptances?.length) {
          setAcceptedIds(
            meData.acceptances.map(
              (a: { legalDocumentVersion: { id: string } }) =>
                a.legalDocumentVersion.id
            )
          );
        }

        if (meData.profile) {
          const p = meData.profile;
          setNif(p.nif ?? "");
          setPhone(p.phone ?? "+351 ");
          setAddressLine(p.addressLine ?? "");
          setPostalCode(p.postalCode ?? "");
          setCity(p.city ?? "");
          setKycStatus(p.kycStatus ?? "NOT_STARTED");
          setKycExternalId(p.kycExternalId ?? null);
          setActivityType(p.activityType ?? "ENI");
          setCompanyName(p.companyName ?? "");
          setCaeCode(p.caeCode ?? "");
          setVatRegime(p.vatRegime ?? "IVA_23");
          setHeadline(p.headline ?? "");
          setBio(p.bio ?? "");
          setPortfolioUrl(p.portfolioUrl ?? "");
          setUploadedDocs(p.documents ?? []);

          if (p.categoryApprovals?.length) {
            setCategories((prev) => {
              const next: Record<CategoryGroup, CategoryConfig> = {
                A_FREE: { ...prev.A_FREE, enabled: false },
                B_LEGAL: { ...prev.B_LEGAL, enabled: false },
                C_ACCOUNTING: { ...prev.C_ACCOUNTING, enabled: false },
              };
              for (const c of p.categoryApprovals) {
                const group = c.categoryGroup as CategoryGroup;
                next[group] = {
                  enabled: true,
                  regulatoryBody:
                    c.regulatoryBody ??
                    (group === "B_LEGAL"
                      ? "OA"
                      : group === "C_ACCOUNTING"
                        ? "OCC"
                        : ""),
                  licenseNumber: c.licenseNumber ?? "",
                  licenseExpiresAt: c.licenseExpiresAt
                    ? c.licenseExpiresAt.slice(0, 10)
                    : "",
                  insuranceInsurer: c.insuranceInsurer ?? "",
                  insurancePolicyNumber: c.insurancePolicyNumber ?? "",
                  insuranceExpiresAt: c.insuranceExpiresAt
                    ? c.insuranceExpiresAt.slice(0, 10)
                    : "",
                };
              }
              return next;
            });
          }
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function handleRunKyc() {
    setVerifyingKyc(true);
    setError(null);
    try {
      const res = await fetch("/api/professionals/kyc/verify", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Erro ao validar KYC.");
        return;
      }
      setKycStatus(data.kycStatus);
      setKycExternalId(data.kycExternalId);
    } finally {
      setVerifyingKyc(false);
    }
  }

  async function handleFileUpload(kind: string, file: File | null) {
    if (!file) return;
    setUploadingKind(kind);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", kind);
      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Erro no carregamento do ficheiro.");
        return;
      }
      setUploadedDocs((prev) => [data.document, ...prev]);
    } finally {
      setUploadingKind(null);
    }
  }

  function toggleLegalDoc(id: string) {
    setAcceptedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  const hasDocKind = (kind: string) => uploadedDocs.some((d) => d.kind === kind);
  const needsRegulated =
    categories.B_LEGAL.enabled || categories.C_ACCOUNTING.enabled;
  const isOnlyCategoryA = categories.A_FREE.enabled && !needsRegulated;

  async function handleSubmit(submitForReview: boolean) {
    setError(null);
    setFieldErrors([]);
    setSuccess(null);
    setSaving(true);

    const selectedCategories = (
      Object.entries(categories) as [CategoryGroup, CategoryConfig][]
    )
      .filter(([, cfg]) => cfg.enabled)
      .map(([group, cfg]) => ({
        categoryGroup: group,
        regulatoryBody: cfg.regulatoryBody || null,
        licenseNumber: cfg.licenseNumber || null,
        licenseExpiresAt: cfg.licenseExpiresAt || null,
        insuranceInsurer: cfg.insuranceInsurer || null,
        insurancePolicyNumber: cfg.insurancePolicyNumber || null,
        insuranceExpiresAt: cfg.insuranceExpiresAt || null,
      }));

    try {
      const res = await fetch("/api/professionals/onboarding", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nif,
          phone,
          addressLine,
          postalCode,
          city,
          kycExternalId,
          activityType: needsRegulated ? activityType : null,
          companyName: needsRegulated ? companyName || null : null,
          caeCode: needsRegulated ? caeCode : null,
          vatRegime: needsRegulated ? vatRegime : "ISENTO_ART_53",
          headline,
          bio,
          portfolioUrl,
          categories: selectedCategories,
          acceptedLegalDocumentIds: acceptedIds,
          submitForReview,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Verifique os campos obrigatórios.");
        const collected: string[] = [];
        if (data.details?.formErrors?.length) {
          collected.push(...data.details.formErrors);
        }
        if (data.details?.fieldErrors) {
          const labels: Record<string, string> = {
            nif: "NIF português",
            phone: "Telefone",
            addressLine: "Morada",
            postalCode: "Código Postal",
            city: "Localidade",
            headline: "Título profissional",
            bio: "Apresentação e experiência",
            portfolioUrl: "Link de Portfólio",
            activityType: "Tipo de atividade",
            companyName: "Denominação Social",
            caeCode: "Código CAE",
            categories: "Categorias / Cédula / Seguro",
            acceptedLegalDocumentIds: "Aceites Legais",
          };
          for (const [key, msgs] of Object.entries(
            data.details.fieldErrors as Record<string, string[] | undefined>
          )) {
            if (msgs?.length) {
              for (const m of msgs) {
                collected.push(`${labels[key] ?? key}: ${m}`);
              }
            }
          }
        }
        setFieldErrors(collected);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setSuccess(data.message);
      if (submitForReview) {
        setTimeout(() => router.push("/profissional/painel"), 1200);
      }
    } catch {
      setError("Erro de rede ao guardar cadastro.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center text-sm text-slate-500">
        A carregar formulário de verificação profissional...
      </div>
    );
  }

  const legalStepNumber = needsRegulated ? 4 : 3;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0E7C66]">
            Fase 1 · Redução de Risco Legal
          </p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">
            Cadastro e Verificação de Profissional
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Escolha primeiro as categorias em que pretende atuar — o formulário
            adapta-se automaticamente aos requisitos legais de cada categoria.
          </p>
        </div>
        <Link
          href="/profissional/painel"
          className="text-sm font-semibold text-[#0F4C5C] hover:underline"
        >
          Ver meu painel →
        </Link>
      </div>

      {!emailVerified && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <strong>Email ainda não verificado.</strong> Pode preencher o
            rascunho, mas terá de confirmar o seu email antes de submeter para
            aprovação manual.
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 space-y-1.5">
          <p className="font-semibold">{error}</p>
          {fieldErrors.length > 0 && (
            <ul className="list-disc pl-5 text-xs space-y-0.5">
              {fieldErrors.map((msg, i) => (
                <li key={i}>{msg}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {success}
        </div>
      )}

      {/* PASSO 1: CATEGORIAS A ATENDER */}
      <section className="bg-white rounded-2xl border border-[#E6E4DD] p-6 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <Scale className="w-5 h-5 text-[#0F4C5C]" />
          <h2 className="text-lg font-bold text-slate-900">
            1. Categorias a Atender
          </h2>
        </div>

        {/* Categoria A */}
        <div
          className={`p-4 rounded-xl border transition-colors space-y-3 ${
            categories.A_FREE.enabled
              ? "border-[#0F4C5C]/40 bg-[#F8F7F4]"
              : "border-slate-200"
          }`}
        >
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={categories.A_FREE.enabled}
              onChange={(e) =>
                setCategories((prev) => ({
                  ...prev,
                  A_FREE: { ...prev.A_FREE, enabled: e.target.checked },
                }))
              }
              className="mt-1 h-4 w-4 accent-[#0F4C5C]"
            />
            <div>
              <p className="font-semibold text-slate-900">
                Categoria A — Serviços Livres
              </p>
              <p className="text-xs text-slate-500">
                Currículo Europeu, Carta de Motivação, LinkedIn, apoio em
                formulários não jurídicos, Aulas de Português.
              </p>
            </div>
          </label>

          {categories.A_FREE.enabled && (
            <div className="pl-7 pt-2 grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Link de Portfólio / LinkedIn
                </label>
                <input
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div className="flex items-end">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-300 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {hasDocKind("PORTFOLIO")
                    ? "Portfólio PDF carregado ✓"
                    : "Carregar Portfólio (opcional)"}
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleFileUpload("PORTFOLIO", e.target.files?.[0] ?? null)
                    }
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Categoria B */}
        <div
          className={`p-4 rounded-xl border transition-colors space-y-4 ${
            categories.B_LEGAL.enabled
              ? "border-[#0F4C5C]/40 bg-[#0F4C5C]/[0.03]"
              : "border-slate-200"
          }`}
        >
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={categories.B_LEGAL.enabled}
              onChange={(e) =>
                setCategories((prev) => ({
                  ...prev,
                  B_LEGAL: { ...prev.B_LEGAL, enabled: e.target.checked },
                }))
              }
              className="mt-1 h-4 w-4 accent-[#0F4C5C]"
            />
            <div>
              <p className="font-semibold text-slate-900">
                Categoria B — Serviços Jurídicos (Regulados: OA / OSAE)
              </p>
              <p className="text-xs text-slate-500">
                Autorização de Residência, Reagrupamento Familiar,
                Nacionalidade. Requer enquadramento fiscal, verificação manual
                no registo público e seguro de responsabilidade civil.
              </p>
            </div>
          </label>

          {categories.B_LEGAL.enabled && (
            <div className="pl-7 grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ordem Profissional *
                </label>
                <select
                  value={categories.B_LEGAL.regulatoryBody}
                  onChange={(e) =>
                    setCategories((prev) => ({
                      ...prev,
                      B_LEGAL: {
                        ...prev.B_LEGAL,
                        regulatoryBody: e.target.value as "OA" | "OSAE",
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="OA">Ordem dos Advogados (OA)</option>
                  <option value="OSAE">
                    Ordem dos Solicitadores e Agentes de Execução (OSAE)
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  N.º da Cédula *
                </label>
                <input
                  value={categories.B_LEGAL.licenseNumber}
                  onChange={(e) =>
                    setCategories((prev) => ({
                      ...prev,
                      B_LEGAL: {
                        ...prev.B_LEGAL,
                        licenseNumber: e.target.value,
                      },
                    }))
                  }
                  placeholder="Ex.: 58412L"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Validade / Revalidação Cédula *
                </label>
                <input
                  type="date"
                  value={categories.B_LEGAL.licenseExpiresAt}
                  onChange={(e) =>
                    setCategories((prev) => ({
                      ...prev,
                      B_LEGAL: {
                        ...prev.B_LEGAL,
                        licenseExpiresAt: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Seguradora (RC Profissional) *
                </label>
                <input
                  value={categories.B_LEGAL.insuranceInsurer}
                  onChange={(e) =>
                    setCategories((prev) => ({
                      ...prev,
                      B_LEGAL: {
                        ...prev.B_LEGAL,
                        insuranceInsurer: e.target.value,
                      },
                    }))
                  }
                  placeholder="Ex.: Fidelidade"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  N.º da Apólice *
                </label>
                <input
                  value={categories.B_LEGAL.insurancePolicyNumber}
                  onChange={(e) =>
                    setCategories((prev) => ({
                      ...prev,
                      B_LEGAL: {
                        ...prev.B_LEGAL,
                        insurancePolicyNumber: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Validade do Seguro *
                </label>
                <input
                  type="date"
                  value={categories.B_LEGAL.insuranceExpiresAt}
                  onChange={(e) =>
                    setCategories((prev) => ({
                      ...prev,
                      B_LEGAL: {
                        ...prev.B_LEGAL,
                        insuranceExpiresAt: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
            </div>
          )}
        </div>

        {/* Categoria C */}
        <div
          className={`p-4 rounded-xl border transition-colors space-y-4 ${
            categories.C_ACCOUNTING.enabled
              ? "border-[#0E7C66]/40 bg-[#0E7C66]/[0.03]"
              : "border-slate-200"
          }`}
        >
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={categories.C_ACCOUNTING.enabled}
              onChange={(e) =>
                setCategories((prev) => ({
                  ...prev,
                  C_ACCOUNTING: {
                    ...prev.C_ACCOUNTING,
                    enabled: e.target.checked,
                  },
                }))
              }
              className="mt-1 h-4 w-4 accent-[#0E7C66]"
            />
            <div>
              <p className="font-semibold text-slate-900">
                Categoria C — Contabilidade e Fiscalidade (Regulados: OCC)
              </p>
              <p className="text-xs text-slate-500">
                Abertura de Atividade, IRS, Contabilidade. Requer enquadramento
                fiscal, inscrição ativa na OCC verificada manualmente e seguro
                de responsabilidade civil.
              </p>
            </div>
          </label>

          {categories.C_ACCOUNTING.enabled && (
            <div className="pl-7 grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  N.º Inscrição OCC *
                </label>
                <input
                  value={categories.C_ACCOUNTING.licenseNumber}
                  onChange={(e) =>
                    setCategories((prev) => ({
                      ...prev,
                      C_ACCOUNTING: {
                        ...prev.C_ACCOUNTING,
                        licenseNumber: e.target.value,
                      },
                    }))
                  }
                  placeholder="Ex.: OCC-91204"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Validade / Revalidação OCC *
                </label>
                <input
                  type="date"
                  value={categories.C_ACCOUNTING.licenseExpiresAt}
                  onChange={(e) =>
                    setCategories((prev) => ({
                      ...prev,
                      C_ACCOUNTING: {
                        ...prev.C_ACCOUNTING,
                        licenseExpiresAt: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Seguradora (RC Profissional) *
                </label>
                <input
                  value={categories.C_ACCOUNTING.insuranceInsurer}
                  onChange={(e) =>
                    setCategories((prev) => ({
                      ...prev,
                      C_ACCOUNTING: {
                        ...prev.C_ACCOUNTING,
                        insuranceInsurer: e.target.value,
                      },
                    }))
                  }
                  placeholder="Ex.: Ageas"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  N.º da Apólice *
                </label>
                <input
                  value={categories.C_ACCOUNTING.insurancePolicyNumber}
                  onChange={(e) =>
                    setCategories((prev) => ({
                      ...prev,
                      C_ACCOUNTING: {
                        ...prev.C_ACCOUNTING,
                        insurancePolicyNumber: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Validade do Seguro *
                </label>
                <input
                  type="date"
                  value={categories.C_ACCOUNTING.insuranceExpiresAt}
                  onChange={(e) =>
                    setCategories((prev) => ({
                      ...prev,
                      C_ACCOUNTING: {
                        ...prev.C_ACCOUNTING,
                        insuranceExpiresAt: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
            </div>
          )}
        </div>

        {/* Uploads obrigatórios para categorias reguladas */}
        {needsRegulated && (
          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] space-y-2">
              <p className="text-xs font-semibold text-slate-900">
                Upload da Cédula Profissional (OA / OSAE / OCC) *
              </p>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-300 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingKind === "PROFESSIONAL_LICENSE"
                  ? "A cifrar..."
                  : hasDocKind("PROFESSIONAL_LICENSE")
                    ? "Cédula carregada ✓"
                    : "Carregar Cédula"}
                <input
                  type="file"
                  accept=".pdf,image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleFileUpload(
                      "PROFESSIONAL_LICENSE",
                      e.target.files?.[0] ?? null
                    )
                  }
                />
              </label>
            </div>

            <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] space-y-2">
              <p className="text-xs font-semibold text-slate-900">
                Comprovativo de Seguro de Responsabilidade Civil *
              </p>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-300 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingKind === "INSURANCE_POLICY"
                  ? "A cifrar..."
                  : hasDocKind("INSURANCE_POLICY")
                    ? "Seguro carregado ✓"
                    : "Carregar Apólice"}
                <input
                  type="file"
                  accept=".pdf,image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleFileUpload(
                      "INSURANCE_POLICY",
                      e.target.files?.[0] ?? null
                    )
                  }
                />
              </label>
            </div>
          </div>
        )}

        {isOnlyCategoryA && (
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-900">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#0E7C66]" />
            <span>
              <strong>Cadastro simplificado (Categoria A):</strong> Como
              selecionou apenas serviços livres, o bloco de Enquadramento Fiscal
              e Atividade (CAE / comprovativo de atividade) não é necessário.
            </span>
          </div>
        )}
      </section>

      {/* PASSO 2: DADOS PESSOAIS, KYC E PERFIL */}
      <section className="bg-white rounded-2xl border border-[#E6E4DD] p-6 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <UserCheck className="w-5 h-5 text-[#0F4C5C]" />
          <h2 className="text-lg font-bold text-slate-900">
            2. Dados Pessoais, Identidade (KYC) e Perfil
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              NIF português (9 dígitos) *
            </label>
            <input
              value={nif}
              onChange={(e) => setNif(e.target.value)}
              placeholder="Ex.: 245891032"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Telefone *
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+351 912 345 678"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Morada profissional *
            </label>
            <input
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              placeholder="Avenida da Liberdade, 110, 3.º Esq."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Código Postal (XXXX-XXX) *
            </label>
            <input
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="1269-046"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Localidade *
            </label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Lisboa"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Título profissional *
            </label>
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder={
                isOnlyCategoryA
                  ? "Ex.: Especialista em Currículo Europeu e LinkedIn em Portugal"
                  : "Ex.: Advogada em Direito da Imigração | Inscrição OA"
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Apresentação e experiência *
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Descreva a sua experiência sem promessas de resultado garantido."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900">
              Verificação de Identidade (KYC via fornecedor externo)
            </p>
            <p className="text-xs text-slate-600">
              Adaptador preparado para Stripe Identity / Sumsub. Obrigatório
              antes de submeter.
            </p>
          </div>
          {kycStatus === "VERIFIED" ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="w-4 h-4" /> KYC Verificado
            </span>
          ) : (
            <button
              type="button"
              onClick={handleRunKyc}
              disabled={verifyingKyc}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#0F4C5C] text-white hover:bg-[#0A3642] disabled:opacity-60 cursor-pointer"
            >
              {verifyingKyc ? "A validar..." : "Iniciar Verificação KYC"}
            </button>
          )}
        </div>
      </section>

      {/* PASSO 3 (CONDICIONAL): ENQUADRAMENTO FISCAL E ATIVIDADE — APENAS B OU C */}
      {needsRegulated && (
        <section className="bg-white rounded-2xl border border-[#E6E4DD] p-6 space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <Building2 className="w-5 h-5 text-[#0F4C5C]" />
            <h2 className="text-lg font-bold text-slate-900">
              3. Enquadramento Fiscal e Atividade (Categorias Reguladas B / C)
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Tipo de atividade *
              </label>
              <select
                value={activityType}
                onChange={(e) =>
                  setActivityType(e.target.value as "ENI" | "SOCIEDADE")
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="ENI">
                  Empresário em Nome Individual (Atividade aberta)
                </option>
                <option value="SOCIEDADE">Sociedade (Unipessoal / Lda.)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Código CAE compatível (5 dígitos) *
              </label>
              <input
                value={caeCode}
                onChange={(e) => setCaeCode(e.target.value)}
                placeholder="Ex.: 69101 (Jurídico) / 69200 (Contabilidade)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            {activityType === "SOCIEDADE" && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Denominação Social *
                </label>
                <input
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ex.: Silva & Associados, Lda."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Regime de IVA *
              </label>
              <select
                value={vatRegime}
                onChange={(e) =>
                  setVatRegime(e.target.value as "IVA_23" | "ISENTO_ART_53")
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="IVA_23">Sujeito a IVA (23% — Continente)</option>
                <option value="ISENTO_ART_53">
                  Isento de IVA (Art.º 53.º CIVA)
                </option>
              </select>
            </div>
          </div>

          {/* Upload cifrado do comprovativo de atividade */}
          <div className="p-4 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#0E7C66]" />
                Comprovativo de Início de Atividade / Certidão Permanente *
              </p>
              <p className="text-xs text-slate-500">
                Guardado cifrado em AES-256-GCM (PDF, JPG ou PNG até 10 MB).
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-white border border-slate-300 hover:border-[#0F4C5C] cursor-pointer">
              <Upload className="w-4 h-4" />
              {uploadingKind === "ACTIVITY_PROOF"
                ? "A cifrar..."
                : hasDocKind("ACTIVITY_PROOF")
                  ? "Carregado ✓ (Substituir)"
                  : "Carregar comprovativo"}
              <input
                type="file"
                accept=".pdf,image/*"
                className="hidden"
                onChange={(e) =>
                  handleFileUpload("ACTIVITY_PROOF", e.target.files?.[0] ?? null)
                }
              />
            </label>
          </div>
        </section>
      )}

      {/* PASSO FINAL: ACEITES LEGAIS OBRIGATÓRIOS */}
      <section className="bg-white rounded-2xl border border-[#E6E4DD] p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-[#0F4C5C]" />
            <h2 className="text-lg font-bold text-slate-900">
              {legalStepNumber}. Declarações e Aceites Legais Obrigatórios
            </h2>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            Textos a validar por advogado
          </span>
        </div>

        <p className="text-xs text-slate-600">
          Cada aceite é registado com versão do documento, data/hora, endereço
          IP e hash criptográfico (SHA-256) para auditoria.
        </p>

        <div className="space-y-4">
          {legalDocs.map((doc) => (
            <div
              key={doc.id}
              className="p-4 rounded-xl border border-slate-200 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900">{doc.titlePt}</p>
                <span className="text-[11px] text-slate-500 font-mono">
                  v{doc.version}
                </span>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs text-slate-600 bg-[#F8F7F4] p-3 rounded-lg border border-slate-100 max-h-40 overflow-y-auto">
                {doc.contentPt}
              </pre>
              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={acceptedIds.includes(doc.id)}
                  onChange={() => toggleLegalDoc(doc.id)}
                  className="h-4 w-4 accent-[#0F4C5C]"
                />
                Li e aceito integralmente ({doc.titlePt})
              </label>
            </div>
          ))}
        </div>
      </section>

      {/* AÇÕES */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => handleSubmit(false)}
          className="px-5 py-3 rounded-xl font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
        >
          Guardar rascunho
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => handleSubmit(true)}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white bg-[#0F4C5C] hover:bg-[#0A3642] disabled:opacity-60 shadow-sm cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" />
          {saving ? "A submeter..." : "Submeter para verificação manual"}
        </button>
      </div>
    </div>
  );
}
