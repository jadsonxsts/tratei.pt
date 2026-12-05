"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  Sparkles,
} from "lucide-react";

const SCENARIOS = [
  {
    id: "migracao",
    label: "🇵🇹 Assessoria em Migração",
    country: "🇵🇹 Portugal",
    category: "Jurídico · Regulado",
    code: "TR482910",
    client: "Mariana Costa",
    service: "Assessoria em Migração",
    summary:
      "Preciso de orientação jurídica para reagrupamento familiar e preparação do dossiê em Lisboa.",
    proposals: [
      {
        name: "Dra. Inês Silva",
        badge: "OA 58412L",
        rating: "4.9 (38)",
        price: "240 €",
        iva: "IVA 23% incl.",
        eta: "Entrega em 3 dias",
        recommended: true,
      },
      {
        name: "Dr. Miguel Duarte",
        badge: "OSAE 7419",
        rating: "4.8 (21)",
        price: "210 €",
        iva: "IVA 23% incl.",
        eta: "Entrega em 5 dias",
        recommended: false,
      },
      {
        name: "Dra. Sofia Lopes",
        badge: "OA 61029P",
        rating: "5.0 (14)",
        price: "280 €",
        iva: "IVA 23% incl.",
        eta: "Entrega em 2 dias",
        recommended: false,
      },
    ],
  },
  {
    id: "academica",
    label: "🎓 Assessoria Académica",
    country: "🇵🇹 Portugal",
    category: "Assessoria Académica",
    code: "TR318274",
    client: "Lucas Pereira",
    service: "Reconhecimento de Diplomas",
    summary:
      "Licenciei-me no Brasil e preciso de reconhecer o diploma em Portugal para me candidatar a um mestrado.",
    proposals: [
      {
        name: "Ana Ribeiro",
        badge: "Mentora verificada",
        rating: "4.9 (61)",
        price: "120 €",
        iva: "Isento Art.º 53.º",
        eta: "Entrega em 4 dias",
        recommended: true,
      },
      {
        name: "João Matos",
        badge: "Doutorado · Verificado",
        rating: "4.8 (27)",
        price: "140 €",
        iva: "IVA 23% incl.",
        eta: "Entrega em 3 dias",
        recommended: false,
      },
      {
        name: "Marta Sousa",
        badge: "Mentora verificada",
        rating: "5.0 (12)",
        price: "110 €",
        iva: "Isento Art.º 53.º",
        eta: "Entrega em 6 dias",
        recommended: false,
      },
    ],
  },
  {
    id: "fiscal",
    label: "🇪🇸 Abrir Atividade / Fiscal",
    country: "🇪🇸 Espanha",
    category: "Fiscal · Regulado",
    code: "TR719304",
    client: "Rafael Oliveira",
    service: "Abrir Atividade",
    summary:
      "Vou trabalhar remotamente como prestador de serviços digitais e preciso de enquadramento fiscal.",
    proposals: [
      {
        name: "Tiago Ferreira",
        badge: "OCC 91204",
        rating: "5.0 (52)",
        price: "145 €",
        iva: "IVA 23% incl.",
        eta: "Entrega em 2 dias",
        recommended: true,
      },
      {
        name: "Carla Mendes",
        badge: "OCC 84511",
        rating: "4.9 (29)",
        price: "160 €",
        iva: "IVA 23% incl.",
        eta: "Entrega em 3 dias",
        recommended: false,
      },
      {
        name: "Bruno Nogueira",
        badge: "OCC 90318",
        rating: "4.7 (19)",
        price: "130 €",
        iva: "Isento Art.º 53.º",
        eta: "Entrega em 4 dias",
        recommended: false,
      },
    ],
  },
  {
    id: "docs",
    label: "🇵🇹 Documentações & Agendamento",
    country: "🇵🇹 Portugal",
    category: "Documentação",
    code: "TR603182",
    client: "Beatriz Almeida",
    service: "Pesquisa Genealógica e Emissão",
    summary:
      "Localização de certidão de nascimento do meu avô no distrito do Porto e emissão atualizada.",
    proposals: [
      {
        name: "Pedro Rocha",
        badge: "Especialista verificado",
        rating: "4.9 (44)",
        price: "95 €",
        iva: "Isento Art.º 53.º",
        eta: "Entrega em 4 dias",
        recommended: true,
      },
      {
        name: "Helena Vieira",
        badge: "Especialista verificada",
        rating: "4.8 (17)",
        price: "110 €",
        iva: "IVA 23% incl.",
        eta: "Entrega em 3 dias",
        recommended: false,
      },
    ],
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Como funciona o pagamento protegido no Tratei?",
    a: "O pagamento é processado por um fornecedor licenciado de pagamentos para marketplaces (Stripe Connect / Mangopay). O valor fica retido em segurança e só é libertado ao profissional depois de confirmar a entrega do serviço. Em caso de problema, existe fluxo de disputa e reembolso.",
  },
  {
    q: "Como sei que o advogado ou contabilista é realmente habilitado?",
    a: "Nenhum profissional de Categoria B (jurídica) ou Categoria C (contabilidade) pode ver pedidos ou enviar propostas sem antes concluir verificação de identidade (KYC), enviar a cédula da OA/OSAE ou inscrição na OCC, apólice de seguro de responsabilidade civil e passar por validação manual no registo público da respetiva Ordem.",
  },
  {
    q: "A Assessoria Académica escreve o meu trabalho ou tese?",
    a: "Não. Os mentores ajudam com candidaturas, reconhecimento de diplomas, metodologia, revisão linguística e formatação, mas a autoria do trabalho é sempre do estudante. Propostas que ofereçam redação de trabalhos avaliativos em nome do estudante são bloqueadas pela moderação.",
  },
  {
    q: "Posso pedir serviços tanto para Portugal quanto para Espanha?",
    a: "Sim! No formulário de pedido de orçamento pode selecionar 🇵🇹 Portugal ou 🇪🇸 Espanha. Todos os valores são apresentados em euros (€) com indicação clara de IVA.",
  },
  {
    q: "Os meus documentos pessoais ficam seguros (RGPD)?",
    a: "Sim. Todos os documentos enviados são cifrados no servidor (AES-256-GCM), ficam acessíveis apenas ao profissional contratado e podem ser eliminados a qualquer momento a seu pedido, em conformidade com o RGPD.",
  },
];

/**
 * Secção 2: Mockup Dinâmico Interativo "Do Pedido às Propostas ao Vivo"
 * Permite clicar nos cenários reais (Migração PT, Fiscal ES, Documentações PT)
 * e ver o painel do cliente atualizar dinamicamente em tempo real!
 */
export function InteractiveLiveMockup() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const current = SCENARIOS[scenarioIdx];

  return (
    <section className="bg-white border-y border-[#E6E4DD] py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D96B43]/10 text-[#D96B43] text-xs font-bold">
            Simulação Interativa
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900">
            Do Pedido ao Painel de Propostas{" "}
            <span className="text-[#0F4C5C]">em tempo real</span>
          </h2>
          <p className="text-sm text-slate-600">
            Experimente trocar o tipo de pedido abaixo para ver como os
            profissionais verificados respondem no seu link de acompanhamento.
          </p>

          {/* Seletor interativo de cenários */}
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {SCENARIOS.map((sc, i) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScenarioIdx(i)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  scenarioIdx === i
                    ? "bg-[#0F4C5C] text-white shadow-xs"
                    : "bg-[#F8F7F4] text-slate-700 border border-[#E6E4DD] hover:border-[#0F4C5C]/40"
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-11 gap-6 items-center">
          {/* LADO ESQUERDO: MOCKUP DO PEDIDO */}
          <div className="lg:col-span-5 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F8F7F4] border border-[#E6E4DD] text-xs font-bold text-slate-700">
              1. Você solicita
            </span>
            <div key={current.id} className="tr-fade-up rounded-3xl border border-[#E6E4DD] bg-[#F8F7F4] p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-lg bg-white border border-[#E6E4DD] text-xs font-bold text-slate-800">
                  {current.country}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#0F4C5C]/10 text-xs font-bold text-[#0F4C5C]">
                  {current.category}
                </span>
              </div>
              <div className="space-y-3 bg-white rounded-2xl border border-[#E6E4DD] p-4 text-xs">
                <div>
                  <p className="text-slate-400 font-semibold uppercase text-[10px]">
                    Cliente
                  </p>
                  <p className="font-bold text-slate-900 mt-0.5">
                    {current.client}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 font-semibold uppercase text-[10px]">
                    Serviço selecionado
                  </p>
                  <p className="font-bold text-[#0F4C5C] mt-0.5">
                    {current.service}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 font-semibold uppercase text-[10px]">
                    Descrição
                  </p>
                  <p className="text-slate-700 mt-0.5 leading-relaxed">
                    {current.summary}
                  </p>
                </div>
              </div>
              <div className="h-10 rounded-xl bg-[#D96B43] text-white font-semibold text-xs flex items-center justify-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Pedido publicado · Código {current.code}
              </div>
            </div>
          </div>

          {/* SETA CENTRAL ANIMADA */}
          <div className="lg:col-span-1 flex justify-center py-2">
            <div className="h-11 w-11 rounded-full bg-[#0E7C66]/10 text-[#0E7C66] flex items-center justify-center animate-pulse rotate-90 lg:rotate-0">
              <ArrowRight className="w-5 h-5" />
            </div>
          </div>

          {/* LADO DIREITO: MOCKUP DINÂMICO DO PAINEL DE PROPOSTAS (ANIMATE-FLOAT) */}
          <div className="lg:col-span-5 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#0E7C66]">
              2. Você recebe &amp; compara
            </span>
            <div className="animate-float rounded-[28px] border-4 border-slate-900 bg-white shadow-xl overflow-hidden">
              {/* Topbar simulada */}
              <div className="bg-[#0F4C5C] text-white px-5 py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold">
                    Tratei · {current.code}
                  </p>
                  <p className="text-[10px] text-white/80">
                    {current.proposals.length} propostas verificadas
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#0E7C66] text-[10px] font-bold">
                  Online
                </span>
              </div>

              {/* Lista de Propostas Dinâmicas */}
              <div key={current.id} className="p-4 space-y-2.5 bg-[#F8F7F4]">
                {current.proposals.map((prop, i) => (
                  <div
                    key={prop.name}
                    style={{ animationDelay: `${150 + i * 220}ms` }}
                    className={`tr-slide-in rounded-2xl p-3.5 bg-white border transition-all ${
                      prop.recommended
                        ? "border-amber-300 ring-1 ring-amber-200/70 shadow-xs"
                        : "border-[#E6E4DD]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-bold text-slate-900">
                            {prop.name}
                          </p>
                          {prop.recommended && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9px] font-bold">
                              <Award className="w-2.5 h-2.5" /> Recomendado
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {prop.badge} · ★ {prop.rating}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-[#0F4C5C]">
                          {prop.price}
                        </p>
                        <p className="text-[9px] text-slate-400">{prop.iva}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-[10px]">
                      <span className="text-slate-500">{prop.eta}</span>
                      <span className="font-bold text-[#0E7C66] flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Verificado
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Secção 3: FAQ Interativo (Accordion)
 */
export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0E7C66]">
          Dúvidas Frequentes
        </p>
        <h2 className="text-3xl font-bold text-slate-900">
          Perguntas frequentes sobre o Tratei
        </h2>
      </div>

      <div className="space-y-3">
        {FAQ_ITEMS.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div
              key={item.q}
              className="bg-white rounded-2xl border border-[#E6E4DD] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenIdx(open ? null : idx)}
                className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-slate-900 hover:bg-slate-50/70 cursor-pointer"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${
                    open ? "rotate-180 text-[#0F4C5C]" : ""
                  }`}
                />
              </button>
              {open && (
                <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
