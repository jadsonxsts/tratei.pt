import React from "react";
import {
  CheckCircle2,
  Clock,
  ShieldCheck,
  XCircle,
  AlertTriangle,
  FileEdit,
} from "lucide-react";
import type { ProfessionalStatus } from "@prisma/client";

export function StatusBadge({ status }: { status: ProfessionalStatus }) {
  const styles: Record<
    ProfessionalStatus,
    { bg: string; text: string; label: string; icon: React.ReactNode }
  > = {
    DRAFT: {
      bg: "bg-slate-100 border-slate-200",
      text: "text-slate-700",
      label: "Rascunho",
      icon: <FileEdit className="w-3.5 h-3.5" />,
    },
    PENDING: {
      bg: "bg-amber-50 border-amber-200",
      text: "text-amber-800",
      label: "Pendente de verificação",
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    APPROVED: {
      bg: "bg-emerald-50 border-emerald-200",
      text: "text-emerald-800",
      label: "Aprovado",
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    SUSPENDED: {
      bg: "bg-orange-50 border-orange-200",
      text: "text-orange-800",
      label: "Suspenso",
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
    },
    REJECTED: {
      bg: "bg-rose-50 border-rose-200",
      text: "text-rose-800",
      label: "Rejeitado",
      icon: <XCircle className="w-3.5 h-3.5" />,
    },
  };

  const current = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${current.bg} ${current.text}`}
    >
      {current.icon}
      {current.label}
    </span>
  );
}

export function VerifiedBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#0E7C66]/10 text-[#0E7C66] border border-[#0E7C66]/25">
      <ShieldCheck className="w-3.5 h-3.5" />
      Profissional verificado
    </span>
  );
}
