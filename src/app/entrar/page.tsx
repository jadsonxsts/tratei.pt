"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TrateiLogo } from "@/components/TrateiLogo";

export default function EntrarPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Credenciais inválidas.");
        return;
      }

      if (data.user.role === "ADMIN") {
        router.push("/admin");
      } else if (data.user.role === "PROFESSIONAL") {
        router.push(
          data.user.professionalProfile
            ? "/profissional/painel"
            : "/profissional/cadastro"
        );
      } else {
        router.push("/");
      }
      router.refresh();
    } catch {
      setError("Erro de rede ao autenticar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto my-12 px-4">
      <div className="bg-white rounded-2xl border border-[#E6E4DD] shadow-sm p-7 space-y-6">
        <div className="space-y-2 text-center">
          <div className="flex justify-center">
            <TrateiLogo size="md" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Entrar na conta</h1>
          <p className="text-sm text-slate-500">
            Aceda ao seu painel de profissional ou administração.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/30 focus:border-[#0F4C5C]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Palavra-passe
            </label>
            <input
              type="password"
              required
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
            {loading ? "A entrar..." : "Entrar"}
          </button>
        </form>

        <div className="rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] p-3.5 text-xs text-slate-600 space-y-1">
          <p className="font-semibold text-slate-800">Acesso rápido (Demo):</p>
          <button
            type="button"
            onClick={() => {
              setEmail("admin@tratei.pt");
              setPassword("AdminTratei2026!");
            }}
            className="block text-left text-[#0F4C5C] hover:underline cursor-pointer"
          >
            • Preencher conta Admin (admin@tratei.pt)
          </button>
          <button
            type="button"
            onClick={() => {
              setEmail("dra.ines.silva@exemplo.pt");
              setPassword("ProTratei2026!");
            }}
            className="block text-left text-[#0F4C5C] hover:underline cursor-pointer"
          >
            • Preencher Profissional Pendente (Cat. B)
          </button>
          <button
            type="button"
            onClick={() => {
              setEmail("tiago.ferreira.occ@exemplo.pt");
              setPassword("ProTratei2026!");
            }}
            className="block text-left text-[#0F4C5C] hover:underline cursor-pointer"
          >
            • Preencher Profissional Aprovado (Cat. C)
          </button>
        </div>

        <p className="text-center text-xs text-slate-500">
          Ainda não tem conta?{" "}
          <Link href="/registar" className="text-[#0F4C5C] font-semibold underline">
            Criar conta
          </Link>
        </p>
      </div>
    </div>
  );
}
