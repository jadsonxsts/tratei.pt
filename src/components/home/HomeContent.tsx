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
  Plane,
  Home,
  Briefcase,
  Handshake,
  UserCheck,
  XCircle,
} from "lucide-react";
import {
  PERSONAS,
  EVERYDAY_TASKS,
  type Persona,
} from "@/lib/home-content";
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

const PERSONA_ICONS: Record<Persona["id"], React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  imigrantes: Plane,
  estudantes: GraduationCap,
  residentes: Home,
  independentes: Briefcase,
};

export function HomeContent() {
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
              Para imigrantes, estudantes e residentes em Portugal e Espanha
            </span>

            <h1
              className="tr-fade-up text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-tight text-slate-900 leading-[1.06]"
              style={{ animationDelay: "80ms" }}
            >
              A papelada do dia a dia,{" "}
              <span className="bg-gradient-to-r from-[#0F4C5C] via-[#0E7C66] to-[#0E7C66] bg-clip-text text-transparent">
                tratada por quem sabe
              </span>
              .
            </h1>

            <p
              className="tr-fade-up text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl"
              style={{ animationDelay: "160ms" }}
            >
              AIMA, NIF, Segurança Social, IRS, nacionalidade, reconhecimento de
              diplomas: descreva o que precisa e receba propostas de advogados,
              solicitadores, contabilistas certificados e especialistas
              verificados. Compare preços em euros, escolha com calma e só
              liberte o pagamento quando o trabalho estiver feito.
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
                { icon: Sparkles, title: "Pedido grátis", sub: "Sem conta nem compromisso", color: "#D96B43" },
                { icon: BadgeCheck, title: "Profissionais verificados", sub: "Cédulas OA · OSAE · OCC", color: "#0E7C66" },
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
          <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-300" />MB WAY, Multibanco, cartão e PIX</span>
          <span className="flex items-center gap-1.5"><BadgeCheck className="w-4 h-4 text-emerald-300" />Verificação manual no registo público</span>
          <span className="flex items-center gap-1.5"><Lock className="w-4 h-4 text-emerald-300" />Documentos cifrados · RGPD</span>
          <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-300" />Preços em euros com IVA indicado</span>
        </div>
      </div>

      {/* 2. O QUE É O TRATEI */}
      <section id="o-que-e" className="scroll-mt-28 max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0E7C66]">
              O que é o Tratei.pt
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Um só sítio para pedir ajuda com a burocracia em Portugal
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Mudar de país, estudar ou simplesmente viver em Portugal implica
              lidar com a AIMA, as Finanças, a Segurança Social, o SNS, as
              universidades e as conservatórias. Cada um tem os seus
              formulários, prazos e regras, quase sempre difíceis de perceber à
              primeira.
            </p>
            <p className="text-slate-600 leading-relaxed">
              No Tratei.pt descreve o seu caso uma única vez. O pedido chega
              apenas a profissionais verificados na área certa, que lhe enviam
              propostas com o preço final, o prazo e o que está incluído. Escolhe
              quem quiser, fala com essa pessoa num chat seguro e recebe o
              trabalho na plataforma.
            </p>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            {[
              {
                icon: UserCheck,
                color: "#0E7C66",
                title: "Quem faz o trabalho",
                text: "Advogados e solicitadores com cédula ativa, contabilistas certificados e especialistas em documentação, apoio académico e carreira, todos verificados manualmente.",
              },
              {
                icon: Handshake,
                color: "#D96B43",
                title: "Como escolhe",
                text: "Compara várias propostas lado a lado, com preço em euros, IVA indicado e prazo de entrega. Não há compromisso até aceitar uma.",
              },
              {
                icon: Lock,
                color: "#0F4C5C",
                title: "Como paga",
                text: "MB WAY, Multibanco, cartão ou PIX. O valor fica retido e só chega ao profissional depois de confirmar que recebeu o serviço.",
              },
              {
                icon: XCircle,
                color: "#64748B",
                title: "O que não somos",
                text: "Não somos um serviço público nem um escritório de advogados. Somos a ponte entre si e o profissional, e nenhuma decisão das entidades públicas pode ser garantida.",
              },
            ].map((card) => (
              <div
                key={card.title}
                className="bg-white rounded-2xl border border-[#E6E4DD] p-5 space-y-2.5"
              >
                <span
                  className="h-10 w-10 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${card.color}14` }}
                >
                  <card.icon className="w-5 h-5" style={{ color: card.color }} />
                </span>
                <h3 className="font-bold text-slate-900">{card.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{card.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. PARA QUEM É */}
      <section id="para-quem" className="scroll-mt-28 bg-white border-y border-[#E6E4DD] py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0E7C66]">
              Para quem é
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Feito para quem tem papéis para tratar e pouco tempo para perceber como
            </h2>
            <p className="text-slate-600 text-sm sm:text-base">
              Seja a primeira autorização de residência ou o IRS de todos os
              anos, há um profissional verificado para o seu caso.
            </p>
          </div>

          <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-5">
            {PERSONAS.map((p) => {
              const Icon = PERSONA_ICONS[p.id];
              return (
                <article
                  key={p.id}
                  className="rounded-3xl border border-[#E6E4DD] bg-[#F8F7F4]/60 p-6 flex flex-col gap-5"
                >
                  <div className="space-y-3 flex-1">
                    <span
                      className="h-11 w-11 rounded-2xl flex items-center justify-center"
                      style={{ backgroundColor: `${p.accent}16` }}
                    >
                      <Icon className="w-5 h-5" style={{ color: p.accent }} />
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">{p.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{p.lead}</p>
                    <ul className="space-y-1.5 text-sm text-slate-700">
                      {p.tasks.map((t) => (
                        <li key={t} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" style={{ color: p.accent }} />
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    href={`/pedir-orcamento?country=${country}&area=${p.area}`}
                    className="inline-flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold text-white hover:opacity-90 transition-opacity"
                    style={{ backgroundColor: p.accent }}
                  >
                    {p.cta}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. COMO FUNCIONA (MOCKUP ANIMADO) */}
      <HowItWorksAnimated />

      {/* 5. SITUAÇÕES DO DIA A DIA */}
      <section id="situacoes" className="scroll-mt-28 max-w-7xl mx-auto px-4 sm:px-6 pt-20">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-10">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0E7C66]">
            Situações do dia a dia
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            Com o que podemos ajudar hoje?
          </h2>
          <p className="text-slate-600 text-sm sm:text-base">
            Escolha a situação mais parecida com a sua. O pedido abre já com o
            serviço certo e só tem de contar os detalhes.
          </p>
        </div>

        <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {EVERYDAY_TASKS.map((t) => (
            <li key={t.slug + t.label}>
              <Link
                href={`/pedir-orcamento?country=${country}&service=${t.slug}`}
                className="group h-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-white border border-[#E6E4DD] hover:border-[#0E7C66]/40 hover:shadow-md transition-all"
              >
                <span>
                  <span className="block text-sm font-bold text-slate-900">{t.label}</span>
                  <span className="block text-xs text-slate-500">{t.hint}</span>
                </span>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#0E7C66] group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 6. ÁREAS DE SERVIÇO */}
      <section id="servicos" className="scroll-mt-28 max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0E7C66]">
              Áreas de serviço
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Cinco áreas, cada uma com os profissionais certos
            </h2>
            <p className="text-slate-600 text-sm sm:text-base">
              As áreas jurídica e fiscal são reguladas: esses pedidos só chegam
              a advogados, solicitadores ou contabilistas certificados com
              cédula ativa na respetiva Ordem.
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
                Descreva o que precisa por palavras suas e encaminhamos para a
                área certa. Se for um ato reservado por lei, só advogados,
                solicitadores ou contabilistas habilitados o recebem.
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

      {/* 7. SIMULAÇÃO INTERATIVA */}
      <InteractiveLiveMockup />

      {/* 8. BLOCO PARA PROFISSIONAIS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-20 pb-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F4C5C] via-[#0A3642] to-[#0E7C66] text-white p-8 sm:p-12 grid lg:grid-cols-12 gap-8 items-center">
          <div aria-hidden="true" className="absolute -right-20 -bottom-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
          <div className="relative lg:col-span-8 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
              <Building2 className="w-3.5 h-3.5" />
              Advogados, contabilistas, mentores académicos e especialistas
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold">
              É profissional? Receba pedidos qualificados e trabalhe com segurança
            </h2>
            <p className="text-sm text-white/85 max-w-2xl leading-relaxed">
              O registo é gratuito. Depois de verificado, recebe o selo{" "}
              <strong>&ldquo;Profissional verificado&rdquo;</strong>, vê os
              pedidos da sua área, envia propostas e recebe com o pagamento já
              assegurado pela plataforma.
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-white/90">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                Sem mensalidade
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
              Registar-me como profissional →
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

      {/* 9. FAQ */}
      <FaqAccordion />
    </div>
  );
}
