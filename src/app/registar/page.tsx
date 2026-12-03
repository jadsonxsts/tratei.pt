"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { TrateiLogo } from "@/components/TrateiLogo";
import { CheckCircle2, Mail, ArrowRight } from "lucide-react";

function RegistarForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const defaultRole =
    searchParams.get("role") === "CLIENT" ? "CLIENT" : "PROFESSIONAL";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"CLIENT" | "PROFESSIONAL">(defaultRole);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Erro ao criar conta.");
        return;
      }
      if (data.devVerificationUrl) {
        setDevVerifyUrl(data.devVerificationUrl);
      } else {
        router.push(
          role === "PROFESSIONAL" ? "/profissional/cadastro" : "/"
        );
      }
    } catch {
      setError("Erro de rede ao criar conta.");
    } finally {
      setLoading(false);
    }
  }

  if (devVerifyUrl) {
    return (
      <div className="max-w-lg mx-auto my-14 bg-white rounded-2xl border border-[#E6E4DD] p-8 space-y-5 shadow-sm">
        <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
          <Mail className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">
          Verifique o seu email
        </h1>
        <p className="text-sm text-slate-600">
          A sua conta foi criada com sucesso. Para continuar (e poder submeter o
          cadastro profissional), confirme o seu endereço de email.
        </p>
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
          <p className="font-semibold">Modo Desenvolvimento (link direto):</p>
          <a
            href={devVerifyUrl}
            className="inline-flex items-center gap-1.5 font-semibold text-[#0F4C5C] underline break-all"
          >
            Confirmar email agora <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto my-12 px-4">
      <div className="bg-white rounded-2xl border border-[#E6E4DD] shadow-sm p-7 space-y-6">
        <div className="space-y-2 text-center">
          <div className="flex justify-center">
            <TrateiLogo size="md" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Criar conta</h1>
          <p className="text-sm text-slate-500">
            Comece com verificação de email obrigatória.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD]">
          <button
            type="button"
            onClick={() => setRole("PROFESSIONAL")}
            className={`py-2 px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              role === "PROFESSIONAL"
                ? "bg-[#0F4C5C] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Sou Profissional
          </button>
          <button
            type="button"
            onClick={() => setRole("CLIENT")}
            className={`py-2 px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              role === "CLIENT"
                ? "bg-[#0F4C5C] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Sou Cliente
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nome completo
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ex.: Maria João Costa"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/30 focus:border-[#0F4C5C]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@exemplo.pt"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/30 focus:border-[#0F4C5C]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Palavra-passe (mín. 8 caracteres)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/30 focus:border-[#0F4C5C]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-semibold text-white bg-[#0F4C5C] hover:bg-[#0A3642] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? "A criar conta..." : "Criar conta"}
          </button>
        </form>

        <div className="flex items-center gap-2 text-xs text-slate-500 pt-2 border-t border-slate-100">
          <CheckCircle2 className="w-4 h-4 text-[#0E7C66] shrink-0" />
          <span>
            Já tem conta?{" "}
            <Link href="/entrar" className="text-[#0F4C5C] font-semibold underline">
              Entrar
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
}

export default function RegistarPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">A carregar...</div>}>
      <RegistarForm />
    </Suspense>
  );
}
