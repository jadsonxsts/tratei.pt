"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Scale,
  Calculator,
  GraduationCap,
  FileText,
  Languages,
  Lock,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  BadgeCheck,
  Building2,
  MessageCircleQuestion,
} from "lucide-react";
import { type CountryOption } from "@/components/CountrySelector";
import { CountryFlag } from "@/components/CountryFlag";
import { HeroQuoteForm } from "@/components/HeroQuoteForm";
import { InteractiveLiveMockup, FaqAccordion } from "@/components/DynamicMockups";
import { HowItWorksAnimated } from "@/components/HowItWorksAnimated";
import {
  SERVICE_AREAS,
  AREA_SERVICE_NAMES,
  type ServiceAreaId,
} from "@/lib/service-areas";

const AREA_ICONS: Record<ServiceAreaId, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  juridico: Scale,
  fiscal: Calculator,
  academica: GraduationCap,
  documentacao: FileText,
  carreira: Languages,
};

export default function HomePage() {
  const [country, setCountry] = useState<CountryOption>("PT");

  return (
    <div>
      {/* 1. HERO */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#F8F7F4] to-[#F8F7F4] border-b border-[#E6E4DD]">
        <div aria-hidden="true" className="absolute inset-0 bg-dot-grid [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-0 h-[28rem] w-[28rem] rounded-full bg-[#0E7C66]/12 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute top-40 -left-24 h-80 w-80 rounded-full bg-[#D96B43]/12 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-[#6D4AFF]/8 blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-20 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-7">
            <span className="tr-fade-up inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white text-[#0E7C66] text-xs font-bold border border-[#0E7C66]/20 shadow-xs">
              <span className="flex items-center gap-1">
                <CountryFlag country="PT" className="w-4 h-3 rounded-[2px]" />
                <CountryFlag country="ES" className="w-4 h-3 rounded-[2px]" />
              </span>
              Profissionais verificados em Portugal &amp; Espanha
            </span>

            <h1
              className="tr-fade-up text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-tight text-slate-900 leading-[1.06]"
              style={{ animationDelay: "80ms" }}
            >
              Resolva a sua vida na Europa com{" "}
              <span className="bg-gradient-to-r from-[#0F4C5C] via-[#0E7C66] to-[#0E7C66] bg-clip-text text-transparent">
                quem está verificado
              </span>
              .
            </h1>

            <p
              className="tr-fade-up text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl"
              style={{ animationDelay: "160ms" }}
            >
              Advogados, contabilistas, mentores académicos e especialistas
              enviam-lhe propostas em euros, com IVA indicado. Paga só quando
              confirmar a entrega.
            </p>

            {/* Atalhos por área */}
            <div className="tr-fade-up flex flex-wrap gap-2" style={{ animationDelay: "240ms" }}>
              {SERVICE_AREAS.map((area) => {
                const Icon = AREA_ICONS[area.id];
                return (
                  <Link
                    key={area.id}
                    href={`/pedir-orcamento?country=${country}&area=${area.id}`}
                    className="group inline-flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full bg-white border border-[#E6E4DD] text-xs font-semibold text-slate-700 hover:border-transparent hover:shadow-md hover:-translate-y-0.5 transition-all"
                  >
                    <span
                      className="h-6 w-6 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: `${area.accent}18` }}
                    >
                      <Icon className="w-3.5 h-3.5" style={{ color: area.accent }} />
                    </span>
                    {area.name}
                    {area.id === "academica" && (
                      <span className="px-1.5 py-0.5 rounded-md bg-[#6D4AFF] text-white text-[9px] font-bold">
                        NOVO
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>

            <ul className="tr-fade-up grid sm:grid-cols-3 gap-3 max-w-2xl pt-1" style={{ animationDelay: "320ms" }}>
              {[
                { icon: Sparkles, title: "Pedido grátis", sub: "Sem compromisso", color: "#D96B43" },
                { icon: BadgeCheck, title: "Cédulas validadas", sub: "OA · OSAE · OCC", color: "#0E7C66" },
                { icon: Lock, title: "Pagamento retido", sub: "Até confirmar a entrega", color: "#0F4C5C" },
              ].map((item) => (
                <li key={item.title} className="flex items-center gap-2.5">
                  <span
                    className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${item.color}14` }}
                  >
                    <item.icon className="w-4 h-4" style={{ color: item.color }} />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-slate-900">{item.title}</span>
                    <span className="block text-[11px] text-slate-500">{item.sub}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 tr-fade-up" style={{ animationDelay: "200ms" }}>
            <HeroQuoteForm country={country} onCountryChange={setCountry} />
          </div>
        </div>
      </section>

      {/* Faixa de confiança */}
      <div className="bg-[#0F4C5C] text-white/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs font-medium">
          <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-300" />Pagamentos via parceiro licenciado</span>
          <span className="flex items-center gap-1.5"><BadgeCheck className="w-4 h-4 text-emerald-300" />Verificação manual no registo público</span>
          <span className="flex items-center gap-1.5"><Lock className="w-4 h-4 text-emerald-300" />Documentos cifrados · RGPD</span>
          <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-300" />Preços em € com IVA indicado</span>
        </div>
      </div>

      {/* 2. COMO FUNCIONA (MOCKUP ANIMADO) */}
      <HowItWorksAnimated />

      {/* 3. ÁREAS DE SERVIÇO */}
      <section id="servicos" className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0E7C66]">
              Áreas de serviço
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Tudo o que precisa, organizado por área
            </h2>
            <p className="text-slate-600 text-sm sm:text-base">
              As áreas jurídica e fiscal são reguladas: só profissionais com
              cédula ativa na respetiva Ordem veem esses pedidos.
            </p>
          </div>
          <Link
            href={`/pedir-orcamento?country=${country}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#D96B43] hover:bg-[#C35A34] shrink-0 shadow-sm"
          >
            <CountryFlag country={country} className="w-4 h-3" />
            Pedir orçamento em {country === "PT" ? "Portugal" : "Espanha"}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {SERVICE_AREAS.map((area) => {
            const Icon = AREA_ICONS[area.id];
            const isNew = area.id === "academica";
            return (
              <div
                key={area.id}
                className="group relative bg-white rounded-3xl border border-[#E6E4DD] p-6 sm:p-7 flex flex-col gap-6 overflow-hidden hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/5 transition-all duration-300"
              >
                <div
                  aria-hidden="true"
                  className="absolute -top-16 -right-16 h-40 w-40 rounded-full opacity-0 group-hover:opacity-100 blur-2xl transition-opacity duration-500"
                  style={{ backgroundColor: `${area.accent}22` }}
                />
                <div className="relative space-y-4 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className="h-12 w-12 rounded-2xl flex items-center justify-center"
                      style={{ backgroundColor: `${area.accent}14` }}
                    >
                      <Icon className="w-6 h-6" style={{ color: area.accent }} />
                    </span>
                    <div className="flex flex-col items-end gap-1.5">
                      {isNew && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white bg-[#6D4AFF]">
                          Novo
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          area.regulated
                            ? "bg-[#0F4C5C] text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {area.regulated ? "Regulado" : "Livre"}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold text-slate-900">{area.name}</h3>
                    <p className="text-xs font-semibold flex items-center gap-1" style={{ color: area.accent }}>
                      <BadgeCheck className="w-3.5 h-3.5" />
                      {area.providerLabel}
                    </p>
                  </div>
                  <ul className="space-y-1.5 text-sm text-slate-600">
                    {AREA_SERVICE_NAMES[area.id].map((name) => (
                      <li key={name} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-slate-300" />
                        {name}
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href={`/pedir-orcamento?country=${country}&area=${area.id}`}
                  className="relative inline-flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold text-white transition-opacity hover:opacity-90"
                  style={{ backgroundColor: area.accent }}
                >
                  Pedir orçamento · {area.shortName}
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            );
          })}

          {/* Não encontra? */}
          <div className="rounded-3xl border-2 border-dashed border-[#E6E4DD] p-6 sm:p-7 flex flex-col justify-between gap-6 bg-[#F8F7F4]/60">
            <div className="space-y-3">
              <span className="h-12 w-12 rounded-2xl bg-white border border-[#E6E4DD] flex items-center justify-center">
                <MessageCircleQuestion className="w-6 h-6 text-slate-500" />
              </span>
              <h3 className="text-xl font-bold text-slate-900">Não encontra o seu caso?</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Descreva o que precisa e indicamos a área certa. Se for um ato
                reservado, só advogados ou contabilistas habilitados o recebem.
              </p>
            </div>
            <Link
              href={`/pedir-orcamento?country=${country}`}
              className="inline-flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold text-[#0F4C5C] bg-white border border-[#E6E4DD] hover:border-[#0F4C5C]/40 transition-colors"
            >
              Descrever o meu pedido
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. SIMULAÇÃO INTERATIVA */}
      <InteractiveLiveMockup />

      {/* 5. BLOCO PARA PROFISSIONAIS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-20 pb-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F4C5C] via-[#0A3642] to-[#0E7C66] text-white p-8 sm:p-12 grid lg:grid-cols-12 gap-8 items-center">
          <div aria-hidden="true" className="absolute -right-20 -bottom-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
          <div className="relative lg:col-span-8 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
              <Building2 className="w-3.5 h-3.5" />
              Advogados, contabilistas, mentores académicos e especialistas
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold">
              Receba pedidos qualificados e trabalhe com segurança
            </h2>
            <p className="text-sm text-white/85 max-w-2xl leading-relaxed">
              Cadastro gratuito. Ative o selo{" "}
              <strong>&ldquo;Profissional verificado&rdquo;</strong>, envie
              propostas na sua área e receba com pagamento garantido pela
              plataforma.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-white/90">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                Sem mensalidade no MVP
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                Comissão transparente por área (10%–15%)
              </span>
            </div>
          </div>
          <div className="relative lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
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

      {/* 6. FAQ */}
      <FaqAccordion />
    </div>
  );
}
