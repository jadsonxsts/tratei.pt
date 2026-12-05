"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TrateiLogo } from "./TrateiLogo";
import {
  LogOut,
  Shield,
  LayoutDashboard,
  Sparkles,
  LogIn,
  ClipboardList,
} from "lucide-react";

interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: "CLIENT" | "PROFESSIONAL" | "ADMIN";
  emailVerifiedAt: string | null;
}

export function Navbar() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data) => setUser(data.user ?? null))
      .catch(() => setUser(null))
      .finally(() => setLoaded(true));
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-lg border-b border-[#E6E4DD]">
      {/* Faixa institucional de transparência legal */}
      <div className="bg-gradient-to-r from-[#0A3642] via-[#0F4C5C] to-[#0E7C66] text-white/95 text-[11px] sm:text-xs py-1.5 px-4 text-center">
        <span>
          O <strong>Tratei</strong> é uma plataforma de intermediação em{" "}
          <strong>Portugal e Espanha</strong>. Os serviços são prestados por
          profissionais independentes.
        </span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="hover:opacity-90 transition-opacity shrink-0">
          <TrateiLogo size="md" />
        </Link>

        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600">
          <Link
            href="/solicitacoes"
            className="hover:text-[#0F4C5C] transition-colors"
          >
            Solicitações
          </Link>
          <Link
            href="/acompanhar"
            className="hover:text-[#0F4C5C] transition-colors"
          >
            Acompanhar Pedido
          </Link>
          <Link
            href="/#como-funciona"
            className="hover:text-[#0F4C5C] transition-colors"
          >
            Como Funciona
          </Link>
          <Link
            href="/#servicos"
            className="hover:text-[#0F4C5C] transition-colors"
          >
            Serviços
          </Link>
          <Link
            href="/profissional/cadastro"
            className="hover:text-[#0F4C5C] transition-colors"
          >
            Sou Profissional
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <Link
            href="/pedir-orcamento"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#D96B43] text-white hover:bg-[#C35A34] shadow-xs transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Pedir Orçamento</span>
          </Link>

          {!loaded ? (
            <div className="h-9 w-24 rounded-xl bg-slate-100 animate-pulse" />
          ) : user ? (
            <>
              {user.role === "ADMIN" && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium bg-[#0F4C5C] text-white hover:bg-[#0A3642] transition-colors"
                >
                  <Shield className="w-4 h-4" />
                  <span className="hidden sm:inline">Admin</span>
                </Link>
              )}
              {user.role === "PROFESSIONAL" && (
                <Link
                  href="/profissional/painel"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium bg-[#0F4C5C] text-white hover:bg-[#0A3642] transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span className="hidden sm:inline">Meu Painel</span>
                </Link>
              )}
              {user.role === "CLIENT" && (
                <Link
                  href="/cliente/pedidos"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium bg-[#0F4C5C] text-white hover:bg-[#0A3642] transition-colors"
                >
                  <ClipboardList className="w-4 h-4" />
                  <span className="hidden sm:inline">Meus Pedidos</span>
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                title="Terminar sessão"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <Link
              href="/entrar"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-[#F8F7F4] border border-[#E6E4DD] hover:border-[#0F4C5C]/40 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span className="hidden sm:inline">Entrar</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
