"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Scale,
  Calculator,
  Briefcase,
  Lock,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Clock,
  BadgeCheck,
  Building2,
} from "lucide-react";
import { type CountryOption } from "@/components/CountrySelector";
import { CountryFlag } from "@/components/CountryFlag";
import { HeroQuoteForm } from "@/components/HeroQuoteForm";
import {
  ProcessShowcaseMockups,
  InteractiveLiveMockup,
  FaqAccordion,
} from "@/components/DynamicMockups";

export default function HomePage() {
  const [country, setCountry] = useState<CountryOption>("PT");

  return (
    <div>
      {/* 1. SPLIT HERO DE ALTA CONVERSÃO COM FORMULÁRIO 3 PASSOS INLINE */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#F8F7F4] to-[#F8F7F4] border-b border-[#E6E4DD]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-[#0E7C66]/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-32 -left-24 h-80 w-80 rounded-full bg-[#D96B43]/10 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-20 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* COLUNA ESQUERDA: PROPOSTA DE VALOR + GRID 2x2 DE CONFIANÇA */}
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0E7C66]/10 text-[#0E7C66] text-xs font-bold border border-[#0E7C66]/20">
              <ShieldCheck className="w-4 h-4" />
              Conectando clientes a profissionais verificados em Portugal &amp;
              Espanha
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-slate-900 leading-[1.08]">
              Receba propostas de{" "}
              <span className="bg-gradient-to-r from-[#0F4C5C] to-[#0E7C66] bg-clip-text text-transparent">
                advogados, contabilistas e especialistas
              </span>{" "}
              verificados.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Descreva o que precisa, compare orçamentos transparentes em euros
              (com IVA indicado) e contrate com pagamento retido até à
              confirmação da entrega.
            </p>

            {/* Grid 2x2 de Confiança */}
            <div className="grid grid-cols-2 gap-3.5 pt-2 max-w-xl">
              {[
                {
                  title: "100% Gratuito",
                  sub: "Peça orçamentos sem compromisso",
                  icon: <Sparkles className="w-4 h-4 text-[#D96B43]" />,
                  bg: "bg-[#D96B43]/10",
                },
                {
                  title: "Cédulas Verificadas",
                  sub: "Validação manual na OA, OSAE e OCC",
                  icon: <BadgeCheck className="w-4 h-4 text-[#0E7C66]" />,
                  bg: "bg-[#0E7C66]/10",
                },
                {
                  title: "Pagamento Retido",
                  sub: "Libertado só após confirmação",
                  icon: <Lock className="w-4 h-4 text-[#0F4C5C]" />,
                  bg: "bg-[#0F4C5C]/10",
                },
                {
                  title: "Acompanhamento Real",
                  sub: "Link direto com código TR######",
                  icon: <Clock className="w-4 h-4 text-[#0F4C5C]" />,
                  bg: "bg-amber-100/80",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="bg-white/90 rounded-2xl border border-[#E6E4DD] p-3.5 flex items-start gap-3"
                >
                  <span
                    className={`h-9 w-9 rounded-xl ${card.bg} flex items-center justify-center shrink-0`}
                  >
                    {card.icon}
                  </span>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-slate-900">
                      {card.title}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {card.sub}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* COLUNA DIREITA: FORMULÁRIO COMPLETO DE 3 PASSOS INLINE */}
          <div className="lg:col-span-5">
            <HeroQuoteForm country={country} onCountryChange={setCountry} />
          </div>
        </div>
      </section>

      {/* 2. 6 PASSOS COM MINI-MOCKUPS UI + BANNER ESCROW (PASSO 7) */}
      <ProcessShowcaseMockups />

      {/* 3. MOCKUP DINÂMICO INTERATIVO: DO PEDIDO ÀS PROPOSTAS AO VIVO */}
      <InteractiveLiveMockup />

      {/* 4. CATEGORIAS A, B e C */}
      <section id="servicos" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0E7C66]">
              Serviços Disponíveis
            </p>
            <h2 className="text-3xl font-bold text-slate-900">
              Três categorias isoladas por habilitação legal
            </h2>
            <p className="text-slate-600 text-sm sm:text-base">
              Encontre o profissional certo para a sua necessidade em Portugal
              ou Espanha.
            </p>
          </div>
          <Link
            href={`/pedir-orcamento?country=${country}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#D96B43] hover:bg-[#C35A34] shrink-0"
          >
            <CountryFlag country={country} className="w-4 h-3" />
            Pedir orçamento em {country === "PT" ? "Portugal" : "Espanha"}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Categoria A */}
          <div className="bg-white rounded-3xl border border-[#E6E4DD] p-6 sm:p-7 flex flex-col justify-between space-y-6 hover:shadow-md transition-all">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                  Categoria A · Livres
                </span>
                <Briefcase className="w-5 h-5 text-[#0F4C5C]" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                Documentação, Apoio e Carreira
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-600">
                <li>• Documentações e Emissão de Documentos</li>
                <li>• Agendamentos</li>
                <li>• Pesquisa Genealógica</li>
                <li>• Currículo Europeu, Carta e LinkedIn</li>
                <li>• Formulários e Aulas de Português</li>
              </ul>
            </div>
            <Link
              href={`/pedir-orcamento?country=${country}&service=documentacoes`}
              className="inline-flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-semibold text-[#0F4C5C] bg-[#F8F7F4] hover:bg-[#0F4C5C] hover:text-white transition-colors"
            >
              Pedir orçamento na Cat. A
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Categoria B */}
          <div className="bg-white rounded-3xl border-2 border-[#0F4C5C]/25 p-6 sm:p-7 flex flex-col justify-between space-y-6 shadow-xs hover:shadow-md transition-all">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#0F4C5C]/10 text-[#0F4C5C]">
                  Categoria B · Regulada
                </span>
                <Scale className="w-5 h-5 text-[#0F4C5C]" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                Advogados e Solicitadores
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-600">
                <li>• Assessoria em Migração e Visto</li>
                <li>• Nacionalidade e Autorização de Residência</li>
                <li>• Intimação AIMA</li>
                <li>• Transcrição de Casamento</li>
                <li>• Reconhecimento de Divórcio</li>
                <li>• Ações Judiciais / Reconhecimento de Sentença</li>
              </ul>
            </div>
            <Link
              href={`/pedir-orcamento?country=${country}&service=assessoria-migracao`}
              className="inline-flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0A3642] transition-colors"
            >
              Encontrar advogado verificado
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Categoria C */}
          <div className="bg-white rounded-3xl border-2 border-[#0E7C66]/25 p-6 sm:p-7 flex flex-col justify-between space-y-6 shadow-xs hover:shadow-md transition-all">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#0E7C66]/10 text-[#0E7C66]">
                  Categoria C · Regulada
                </span>
                <Calculator className="w-5 h-5 text-[#0E7C66]" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                Contabilistas Certificados
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-600">
                <li>• Abrir Atividade</li>
                <li>• Declaração de IRS</li>
                <li>• Contabilidade</li>
              </ul>
            </div>
            <Link
              href={`/pedir-orcamento?country=${country}&service=abertura-de-atividade`}
              className="inline-flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#0E7C66] hover:bg-[#0B6352] transition-colors"
            >
              Encontrar contabilista verificado
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. BLOCO PARA PROFISSIONAIS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
        <div className="rounded-3xl bg-gradient-to-br from-[#0F4C5C] via-[#0A3642] to-[#0E7C66] text-white p-8 sm:p-10 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
              <Building2 className="w-3.5 h-3.5" />
              Para Advogados, Solicitadores, Contabilistas e Especialistas
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold">
              Receba pedidos qualificados e trabalhe com segurança jurídica
            </h2>
            <p className="text-sm text-white/85 max-w-2xl leading-relaxed">
              Cadastro gratuito. Ative o selo{" "}
              <strong>&ldquo;Profissional verificado&rdquo;</strong>, envie
              propostas na sua categoria e receba com pagamento garantido pela
              plataforma.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-white/90">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                Sem mensalidade no MVP
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                Comissão transparente por categoria (10%–15%)
              </span>
            </div>
          </div>
          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
            <Link
              href="/registar?role=PROFESSIONAL"
              className="px-6 py-3.5 rounded-xl font-bold text-sm text-center bg-[#D96B43] hover:bg-[#C35A34] text-white shadow-sm transition-colors"
            >
              Cadastrar como Profissional →
            </Link>
            <Link
              href="/acompanhar"
              className="px-6 py-3 rounded-xl font-semibold text-xs text-center bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-colors"
            >
              Já sou cliente · Acompanhar pedido
            </Link>
          </div>
        </div>
      </section>

      {/* 6. FAQ INTERATIVO */}
      <FaqAccordion />
    </div>
  );
}
