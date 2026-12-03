"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  Download,
  FileText,
  Lock,
  MessageSquareLock,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";

const SCENARIOS = [
  {
    id: "migracao",
    label: "🇵🇹 Assessoria em Migração",
    country: "🇵🇹 Portugal",
    category: "Cat. B · Regulada",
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
    id: "fiscal",
    label: "🇪🇸 Abrir Atividade / Fiscal",
    country: "🇪🇸 Espanha",
    category: "Cat. C · Regulada",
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
    category: "Cat. A · Livre",
    code: "TR603182",
    client: "Beatriz Almeida",
    service: "Pesquisa Genealógica e Emissão",
    summary:
      "Localização de certidão de nascimento do meu avô no distrito do Porto e emissão atualizada.",
    proposals: [
      {
        name: "Pedro Rocha",
        badge: "Verificado · Cat. A",
        rating: "4.9 (44)",
        price: "95 €",
        iva: "Isento Art.º 53.º",
        eta: "Entrega em 4 dias",
        recommended: true,
      },
      {
        name: "Helena Vieira",
        badge: "Verificada · Cat. A",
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
    q: "Posso pedir serviços tanto para Portugal quanto para Espanha?",
    a: "Sim! No formulário de pedido de orçamento pode selecionar 🇵🇹 Portugal ou 🇪🇸 Espanha. Todos os valores são apresentados em euros (€) com indicação clara de IVA.",
  },
  {
    q: "Os meus documentos pessoais ficam seguros (RGPD)?",
    a: "Sim. Todos os documentos enviados são cifrados no servidor (AES-256-GCM), ficam acessíveis apenas ao profissional contratado e podem ser eliminados a qualquer momento a seu pedido, em conformidade com o RGPD.",
  },
];

/**
 * Secção 1: 6 Passos com Mini-Mockups UI Embutidos + Banner Full-Width de Pagamento Protegido (Passo 7)
 * Inspirado na estrutura visual "Transparência do Início ao Fim" do UniFreela, com paleta Tratei.pt.
 */
export function ProcessShowcaseMockups() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-10">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5 text-[#D96B43]" />
          Transparência do Início ao Fim
        </span>
        <h2 className="text-3xl sm:text-4xl font-bold text-slate-900">
          Como funciona na prática,{" "}
          <span className="text-[#0E7C66]">passo a passo</span>
        </h2>
        <p className="text-sm sm:text-base text-slate-600">
          Veja exatamente como o seu pedido chega a profissionais verificados e
          como o seu pagamento permanece protegido.
        </p>
      </div>

      {/* Grid 3x2 de Mini-Mockups UI */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Passo 1 */}
        <div className="bg-white rounded-3xl border border-[#E6E4DD] p-6 flex flex-col justify-between gap-5 hover:shadow-md transition-shadow">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-[#D96B43]">PASSO 1</span>
            <h3 className="text-lg font-bold text-slate-900">Você solicita</h3>
            <p className="text-xs text-slate-600">
              Escolhe Portugal ou Espanha, seleciona o serviço e descreve o seu
              caso em 2 minutos.
            </p>
          </div>
          <div className="rounded-2xl bg-[#F8F7F4] border border-[#E6E4DD] p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-500">País</span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-[#E6E4DD] font-bold text-slate-800">
                🇵🇹 Portugal
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-500">Serviço</span>
              <span className="font-bold text-[#0F4C5C]">Nacionalidade</span>
            </div>
            <div className="h-8 rounded-xl bg-[#0F4C5C] text-white font-semibold flex items-center justify-center">
              Publicar Pedido Grátis
            </div>
          </div>
        </div>

        {/* Passo 2 */}
        <div className="bg-white rounded-3xl border border-[#E6E4DD] p-6 flex flex-col justify-between gap-5 hover:shadow-md transition-shadow">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-[#0F4C5C]">PASSO 2</span>
            <h3 className="text-lg font-bold text-slate-900">
              Distribuímos com critério
            </h3>
            <p className="text-xs text-slate-600">
              Apenas profissionais aprovados naquela categoria (A, B ou C)
              recebem o pedido.
            </p>
          </div>
          <div className="rounded-2xl bg-[#F8F7F4] border border-[#E6E4DD] p-4 flex items-center justify-center relative h-32">
            <div className="flex items-center gap-3">
              <div className="space-y-2">
                <span className="block px-2.5 py-1 rounded-lg bg-white border border-[#0F4C5C]/25 text-[11px] font-bold text-[#0F4C5C]">
                  OA
                </span>
                <span className="block px-2.5 py-1 rounded-lg bg-white border border-[#0E7C66]/25 text-[11px] font-bold text-[#0E7C66]">
                  OCC
                </span>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-[#0F4C5C] text-white flex items-center justify-center shadow-sm animate-pulse">
                <Share2 className="w-5 h-5" />
              </div>
              <div className="space-y-2">
                <span className="block px-2.5 py-1 rounded-lg bg-white border border-[#0F4C5C]/25 text-[11px] font-bold text-[#0F4C5C]">
                  OSAE
                </span>
                <span className="block px-2.5 py-1 rounded-lg bg-white border border-[#D96B43]/30 text-[11px] font-bold text-[#D96B43]">
                  Cat. A
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Passo 3 */}
        <div className="bg-white rounded-3xl border border-[#E6E4DD] p-6 flex flex-col justify-between gap-5 hover:shadow-md transition-shadow">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-[#0E7C66]">PASSO 3</span>
            <h3 className="text-lg font-bold text-slate-900">
              Propostas no seu link
            </h3>
            <p className="text-xs text-slate-600">
              Acompanha tudo em tempo real pelo seu link único{" "}
              <code className="text-[11px]">TR######</code>.
            </p>
          </div>
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0E7C66] flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#0E7C66] animate-pulse" />
                Nova proposta recebida
              </span>
              <span className="text-[10px] text-slate-500">agora</span>
            </div>
            <p className="text-slate-700 leading-relaxed">
              &ldquo;Inclui análise documental completa e preparação do pedido
              com acompanhamento digital.&rdquo;
            </p>
          </div>
        </div>

        {/* Passo 4 */}
        <div className="bg-white rounded-3xl border border-[#E6E4DD] p-6 flex flex-col justify-between gap-5 hover:shadow-md transition-shadow">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-[#D96B43]">PASSO 4</span>
            <h3 className="text-lg font-bold text-slate-900">
              Compara e escolhe
            </h3>
            <p className="text-xs text-slate-600">
              Avalia preço total em EUR (com IVA), prazo e selo &ldquo;Profissional
              verificado&rdquo;.
            </p>
          </div>
          <div className="rounded-2xl bg-[#F8F7F4] border border-[#E6E4DD] p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-8 w-8 rounded-full bg-[#0F4C5C] text-white font-bold flex items-center justify-center text-[11px]">
                  IS
                </span>
                <div>
                  <p className="font-bold text-slate-900">Dra. Inês S.</p>
                  <p className="text-[10px] text-amber-600 flex items-center gap-0.5">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    4.9 (38) · OA
                  </p>
                </div>
              </div>
              <span className="font-bold text-[#0F4C5C] text-sm">240 €</span>
            </div>
            <div className="h-8 rounded-xl bg-[#0E7C66] text-white font-semibold flex items-center justify-center">
              Aceitar Proposta
            </div>
          </div>
        </div>

        {/* Passo 5 */}
        <div className="bg-white rounded-3xl border border-[#E6E4DD] p-6 flex flex-col justify-between gap-5 hover:shadow-md transition-shadow">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-[#0F4C5C]">PASSO 5</span>
            <h3 className="text-lg font-bold text-slate-900">
              Chat interno protegido
            </h3>
            <p className="text-xs text-slate-600">
              Sem partilha de contactos antes do pagamento. Depois de pago,
              comunicação direta liberada.
            </p>
          </div>
          <div className="rounded-2xl bg-[#F8F7F4] border border-[#E6E4DD] p-4 flex flex-col items-center justify-center gap-2 text-xs h-32">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 rounded-lg bg-white border border-[#E6E4DD] font-bold text-slate-700">
                Cliente
              </span>
              <MessageSquareLock className="w-5 h-5 text-[#0E7C66] animate-pulse" />
              <span className="px-2.5 py-1 rounded-lg bg-white border border-[#E6E4DD] font-bold text-slate-700">
                Profissional
              </span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0E7C66] font-semibold text-[11px]">
              Contactos liberados após pagamento
            </span>
          </div>
        </div>

        {/* Passo 6 */}
        <div className="bg-white rounded-3xl border border-[#E6E4DD] p-6 flex flex-col justify-between gap-5 hover:shadow-md transition-shadow">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-[#0E7C66]">PASSO 6</span>
            <h3 className="text-lg font-bold text-slate-900">
              Entrega cifrada &amp; avaliação
            </h3>
            <p className="text-xs text-slate-600">
              Recebe os documentos cifrados, confirma a entrega e avalia o
              profissional.
            </p>
          </div>
          <div className="rounded-2xl bg-[#F8F7F4] border border-[#E6E4DD] p-4 space-y-2.5 text-xs">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#0F4C5C] shrink-0" />
              <div className="truncate">
                <p className="font-bold text-slate-900 truncate">
                  Dossie_Final_Verificado.pdf
                </p>
                <p className="text-[10px] text-slate-500">
                  2.4 MB · Cifrado AES-256
                </p>
              </div>
            </div>
            <div className="h-8 rounded-xl bg-white border border-[#0F4C5C]/25 text-[#0F4C5C] font-semibold flex items-center justify-center gap-1.5">
              <Download className="w-3.5 h-3.5" />
              Descarregar &amp; Confirmar
            </div>
          </div>
        </div>
      </div>

      {/* PASSO 7 FULL-WIDTH BANNER: PAGAMENTO SEGURO / ESCROW */}
      <div className="rounded-3xl border-2 border-[#0E7C66]/25 bg-gradient-to-r from-emerald-50/90 via-white to-[#F8F7F4] p-6 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-6 shadow-xs">
        <div className="flex items-start gap-4 max-w-2xl">
          <div className="h-12 w-12 rounded-2xl bg-[#0E7C66] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Lock className="w-6 h-6 animate-pulse" />
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0E7C66]">
                Passo 7 · Pagamento Seguro
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0E7C66] text-white">
                Retenção Ativa (Escrow)
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
              O seu pagamento só é libertado quando confirmar a entrega
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Os pagamentos são processados por parceiro licenciado (Stripe
              Connect / Mangopay). A plataforma nunca guarda o dinheiro
              diretamente e oferece mediação em caso de disputa.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#0E7C66]/25 px-6 py-5 text-center space-y-1 shadow-xs shrink-0 min-w-[200px]">
          <ShieldCheck className="w-8 h-8 text-[#0E7C66] mx-auto" />
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Garantia Tratei
          </p>
          <p className="text-lg font-bold text-[#0F4C5C]">100% Protegido</p>
          <p className="text-[11px] text-slate-500">EUR (€) · IVA indicado</p>
        </div>
      </div>
    </section>
  );
}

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
            <div className="rounded-3xl border border-[#E6E4DD] bg-[#F8F7F4] p-6 space-y-4 shadow-xs">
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
              <div className="p-4 space-y-2.5 bg-[#F8F7F4]">
                {current.proposals.map((prop) => (
                  <div
                    key={prop.name}
                    className={`rounded-2xl p-3.5 bg-white border transition-all ${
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
