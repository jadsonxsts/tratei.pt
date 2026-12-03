"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("A verificar o seu endereço de email...");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Link de verificação inválido ou incompleto.");
      return;
    }

    fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (res.ok) {
          setStatus("ok");
          setMessage(data.message ?? "Email verificado com sucesso!");
        } else {
          setStatus("error");
          setMessage(data.error ?? "Não foi possível verificar o email.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Erro de rede ao verificar o email.");
      });
  }, [token]);

  return (
    <div className="max-w-md mx-auto my-16 px-4">
      <div className="bg-white rounded-2xl border border-[#E6E4DD] p-8 text-center space-y-4 shadow-sm">
        {status === "loading" && (
          <Loader2 className="w-10 h-10 text-[#0F4C5C] animate-spin mx-auto" />
        )}
        {status === "ok" && (
          <CheckCircle2 className="w-12 h-12 text-[#0E7C66] mx-auto" />
        )}
        {status === "error" && (
          <XCircle className="w-12 h-12 text-rose-600 mx-auto" />
        )}

        <h1 className="text-xl font-bold text-slate-900">
          {status === "ok"
            ? "Email verificado"
            : status === "error"
              ? "Falha na verificação"
              : "A verificar..."}
        </h1>
        <p className="text-sm text-slate-600">{message}</p>

        {status === "ok" && (
          <div className="pt-2 flex flex-col gap-2">
            <Link
              href="/profissional/cadastro"
              className="w-full py-2.5 rounded-xl font-semibold text-white bg-[#0F4C5C] hover:bg-[#0A3642]"
            >
              Continuar para Cadastro Profissional
            </Link>
            <Link
              href="/"
              className="text-xs text-slate-500 hover:underline"
            >
              Voltar à página inicial
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">A carregar...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
