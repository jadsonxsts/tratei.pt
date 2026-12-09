"use client";

import React, { useEffect, useState } from "react";
import {
  BadgeCheck,
  CheckCircle2,
  FileText,
  Lock,
  MousePointer2,
  Pause,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Unlock,
  Users,
  Wallet,
} from "lucide-react";

const STEP_MS = 6000;

interface Pro {
  initials: string;
  name: string;
  credential: string;
  price: string;
  eta: string;
  rating: string;
}

interface Scenario {
  id: string;
  areaLabel: string;
  accent: string;
  country: string;
  service: string;
  code: string;
  description: string;
  pros: Pro[];
  blocked: string[];
  deliverable: string;
}

const SCENARIOS: Scenario[] = [
  {
    id: "academica",
    areaLabel: "Assessoria Académica",
    accent: "#6D4AFF",
    country: "🇵🇹 Portugal",
    service: "Candidatura a Universidades",
    code: "TR318274",
    description:
      "Quero candidatar-me a um mestrado em Lisboa ou no Porto e preciso de ajuda com prazos, documentos e carta de motivação.",
    pros: [
      { initials: "AR", name: "Ana Ribeiro", credential: "Mentora · Verificada", price: "180 €", eta: "5 dias", rating: "4.9" },
      { initials: "JM", name: "João Matos", credential: "Doutorado · Verificado", price: "150 €", eta: "7 dias", rating: "4.8" },
      { initials: "CL", name: "Carla Lima", credential: "Mentora · Verificada", price: "210 €", eta: "3 dias", rating: "5.0" },
    ],
    blocked: ["Jurídico", "Fiscal"],
    deliverable: "Plano_Candidatura_Mestrado.pdf",
  },
  {
    id: "juridico",
    areaLabel: "Jurídico & Imigração",
    accent: "#0F4C5C",
    country: "🇵🇹 Portugal",
    service: "Nacionalidade Portuguesa",
    code: "TR482910",
    description:
      "Sou neto de português e quero pedir a nacionalidade. Preciso de análise dos documentos e acompanhamento do processo.",
    pros: [
      { initials: "IS", name: "Dra. Inês Silva", credential: "OA 58412L", price: "240 €", eta: "3 dias", rating: "4.9" },
      { initials: "MD", name: "Dr. Miguel Duarte", credential: "OSAE 7419", price: "210 €", eta: "5 dias", rating: "4.8" },
      { initials: "SL", name: "Dra. Sofia Lopes", credential: "OA 61029P", price: "280 €", eta: "2 dias", rating: "5.0" },
    ],
    blocked: ["Académica", "Documentação"],
    deliverable: "Dossie_Nacionalidade.pdf",
  },
  {
    id: "fiscal",
    areaLabel: "Contabilidade & Fiscal",
    accent: "#0E7C66",
    country: "🇪🇸 Espanha",
    service: "Abrir Atividade",
    code: "TR719304",
    description:
      "Vou trabalhar como freelancer de design e preciso de abrir atividade e perceber que impostos vou pagar.",
    pros: [
      { initials: "TF", name: "Tiago Ferreira", credential: "OCC 91204", price: "145 €", eta: "2 dias", rating: "5.0" },
      { initials: "CM", name: "Carla Mendes", credential: "OCC 84511", price: "160 €", eta: "3 dias", rating: "4.9" },
      { initials: "BN", name: "Bruno Nogueira", credential: "OCC 90318", price: "130 €", eta: "4 dias", rating: "4.7" },
    ],
    blocked: ["Jurídico", "Carreira"],
    deliverable: "Enquadramento_Fiscal.pdf",
  },
];

const STEPS = [
  {
    icon: Send,
    title: "Descreva o que precisa",
    text: "Escolha o país e a área e conte o seu caso em 2 minutos. É grátis, sem conta e sem compromisso.",
  },
  {
    icon: Users,
    title: "Só verificados recebem",
    text: "O pedido chega apenas a profissionais aprovados naquela área. Cédulas validadas na OA, OSAE e OCC.",
  },
  {
    icon: Sparkles,
    title: "Compare e escolha",
    text: "Receba propostas com o preço final em euros, o IVA indicado, o prazo e as avaliações.",
  },
  {
    icon: ShieldCheck,
    title: "Pague com proteção",
    text: "O valor fica retido e só é libertado quando confirmar que recebeu o serviço.",
  },
];

/**
 * Secção "Como funciona" com um mockup animado que percorre os 4 passos
 * automaticamente, alternando entre cenários (académico, jurídico, fiscal).
 */
export function HowItWorksAnimated() {
  const [step, setStep] = useState(0);
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const autoplay = !paused && !reducedMotion;

  useEffect(() => {
    if (!autoplay) return;
    const t = setTimeout(() => {
      if (step === STEPS.length - 1) {
        setScenarioIdx((i) => (i + 1) % SCENARIOS.length);
        setStep(0);
      } else {
        setStep((s) => s + 1);
      }
    }, STEP_MS);
    return () => clearTimeout(t);
  }, [step, autoplay]);

  const scenario = SCENARIOS[scenarioIdx];

  return (
    <section
      id="como-funciona"
      className="relative overflow-hidden py-20 bg-white border-y border-[#E6E4DD]"
    >
      <div aria-hidden="true" className="absolute inset-0 bg-dot-grid opacity-60" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-[#D96B43]" />
            Como funciona
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            Do pedido à entrega,{" "}
            <span className="text-[#0E7C66]">em 4 passos</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Veja o percurso real de um pedido no Tratei. A demonstração
            alterna entre um caso académico, jurídico e fiscal.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Lista de passos */}
          <ol className="lg:col-span-5 space-y-3 order-2 lg:order-1">
            {STEPS.map((s, i) => {
              const active = i === step;
              const done = i < step;
              const Icon = s.icon;
              return (
                <li key={s.title}>
                  <button
                    type="button"
                    onClick={() => setStep(i)}
                    aria-current={active ? "step" : undefined}
                    className={`relative w-full text-left rounded-2xl border p-4 sm:p-5 flex gap-4 overflow-hidden transition-all cursor-pointer ${
                      active
                        ? "bg-white border-[#0F4C5C]/30 shadow-lg shadow-[#0F4C5C]/5"
                        : "bg-white/60 border-[#E6E4DD] hover:bg-white"
                    }`}
                  >
                    <span
                      className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        active
                          ? "bg-[#0F4C5C] text-white"
                          : done
                            ? "bg-[#0E7C66]/10 text-[#0E7C66]"
                            : "bg-[#F8F7F4] text-slate-400"
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <Icon className="w-5 h-5" />
                      )}
                    </span>
                    <span className="space-y-1">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Passo {i + 1}
                      </span>
                      <span
                        className={`block font-bold ${active ? "text-slate-900" : "text-slate-700"}`}
                      >
                        {s.title}
                      </span>
                      <span
                        className={`block text-xs leading-relaxed text-slate-600 transition-all ${
                          active ? "max-h-24 opacity-100" : "max-h-0 opacity-0 lg:max-h-24 lg:opacity-70"
                        }`}
                      >
                        {s.text}
                      </span>
                    </span>
                    {active && (
                      <span className="absolute left-0 bottom-0 h-0.5 w-full bg-[#E6E4DD]">
                        <span
                          key={`${scenarioIdx}-${step}-${autoplay}`}
                          className="tr-fill block h-full bg-gradient-to-r from-[#0F4C5C] to-[#0E7C66]"
                          style={{
                            animationDuration: `${STEP_MS}ms`,
                            animationPlayState: autoplay ? "running" : "paused",
                          }}
                        />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}

            <div className="flex items-center justify-between pt-2 px-1">
              <div className="flex gap-1.5">
                {SCENARIOS.map((sc, i) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setScenarioIdx(i);
                      setStep(0);
                    }}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                      i === scenarioIdx
                        ? "text-white border-transparent"
                        : "bg-white text-slate-600 border-[#E6E4DD] hover:border-slate-300"
                    }`}
                    style={i === scenarioIdx ? { backgroundColor: sc.accent } : undefined}
                  >
                    {sc.areaLabel}
                  </button>
                ))}
              </div>
              {!reducedMotion && (
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                  aria-label={paused ? "Retomar demonstração" : "Pausar demonstração"}
                >
                  {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {paused ? "Retomar" : "Pausar"}
                </button>
              )}
            </div>
          </ol>

          {/* Mockup animado */}
          <div className="lg:col-span-7 order-1 lg:order-2">
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-6 rounded-[40px] blur-2xl opacity-25 transition-colors duration-700"
                style={{ backgroundColor: scenario.accent }}
              />
              <div className="relative rounded-[28px] border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 overflow-hidden">
                {/* barra do browser */}
                <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 bg-[#F8F7F4]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#28C840]" />
                  <span className="ml-3 flex-1 max-w-xs h-6 rounded-md bg-white border border-slate-200 text-[10px] text-slate-400 flex items-center px-2.5 gap-1.5">
                    <Lock className="w-2.5 h-2.5" />
                    tratei.pt/{step === 0 ? "pedir-orcamento" : `acompanhar/${scenario.code}`}
                  </span>
                </div>

                <div
                  key={`${scenario.id}-${step}`}
                  className="p-5 sm:p-7 h-[400px] sm:h-[420px] bg-gradient-to-b from-white to-[#F8F7F4]"
                >
                  {step === 0 && <ScreenRequest scenario={scenario} animate={!reducedMotion} />}
                  {step === 1 && <ScreenDistribute scenario={scenario} />}
                  {step === 2 && <ScreenProposals scenario={scenario} />}
                  {step === 3 && <ScreenEscrow scenario={scenario} />}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */

function ScreenRequest({ scenario, animate }: { scenario: Scenario; animate: boolean }) {
  const full = scenario.description;
  const [typed, setTyped] = useState(animate ? 0 : full.length);

  useEffect(() => {
    if (!animate) return;
    const start = setTimeout(() => {
      const iv = setInterval(() => {
        setTyped((n) => {
          if (n >= full.length) {
            clearInterval(iv);
            return n;
          }
          return n + 1;
        });
      }, 26);
    }, 700);
    return () => clearTimeout(start);
  }, [animate, full.length]);

  const finished = typed >= full.length;

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="tr-fade-up flex items-center justify-between">
        <p className="text-sm font-bold text-slate-900">Novo pedido de orçamento</p>
        <span className="text-[10px] font-semibold text-slate-400">Passo 1 de 3</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="País" delay={100}>
          <span className="font-bold text-slate-800">{scenario.country}</span>
        </Field>
        <Field label="Área" delay={250}>
          <span className="font-bold" style={{ color: scenario.accent }}>
            {scenario.areaLabel}
          </span>
        </Field>
      </div>
      <Field label="Serviço" delay={400}>
        <span className="font-bold text-slate-900">{scenario.service}</span>
      </Field>
      <div className="tr-fade-up flex-1 rounded-xl border-2 bg-white p-3.5 text-xs leading-relaxed text-slate-700" style={{ animationDelay: "550ms", borderColor: `${scenario.accent}55` }}>
        <p className="text-[10px] font-semibold uppercase text-slate-400 mb-1">Descreva o seu caso</p>
        {full.slice(0, typed)}
        {!finished && <span className="tr-caret inline-block w-[2px] h-3.5 align-middle bg-slate-900 ml-0.5" />}
      </div>
      <div className="relative">
        <div
          className={`h-11 rounded-xl text-white text-sm font-bold flex items-center justify-center gap-2 transition-all ${finished ? "tr-press" : "opacity-60"}`}
          style={{
            backgroundColor: "#D96B43",
            animationDelay: finished ? "500ms" : undefined,
          }}
        >
          <Send className="w-4 h-4" />
          Publicar pedido grátis
        </div>
        {finished && (
          <MousePointer2
            className="tr-cursor absolute right-[38%] top-4 w-5 h-5 text-slate-900 fill-white drop-shadow"
          />
        )}
      </div>
    </div>
  );
}

function Field({ label, children, delay }: { label: string; children: React.ReactNode; delay: number }) {
  return (
    <div
      className="tr-fade-up rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
      style={{ animationDelay: `${delay}ms` }}
    >
      <p className="text-[10px] font-semibold uppercase text-slate-400">{label}</p>
      <div className="mt-0.5">{children}</div>
    </div>
  );
}

function ScreenDistribute({ scenario }: { scenario: Scenario }) {
  // Posições em % dentro da área 100x100
  const nodes = [
    { x: 24, y: 16 },
    { x: 76, y: 16 },
    { x: 50, y: 88 },
  ];
  const blockedNodes = [
    { x: 17, y: 62 },
    { x: 83, y: 62 },
  ];

  return (
    <div className="h-full flex flex-col">
      <div className="tr-fade-up flex items-center justify-between mb-2">
        <p className="text-sm font-bold text-slate-900">A distribuir o seu pedido</p>
        <span
          className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
          style={{ backgroundColor: scenario.accent }}
        >
          {scenario.areaLabel}
        </span>
      </div>
      <div className="relative flex-1">
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {nodes.map((n, i) => (
            <line
              key={i}
              x1="50" y1="48" x2={n.x} y2={n.y}
              stroke={scenario.accent}
              strokeWidth="0.6"
              vectorEffect="non-scaling-stroke"
              className="tr-draw"
              style={{ animationDelay: `${600 + i * 350}ms`, strokeWidth: 2 }}
            />
          ))}
          {blockedNodes.map((n, i) => (
            <line
              key={`b${i}`}
              x1="50" y1="48" x2={n.x} y2={n.y}
              stroke="#CBD5E1"
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
              className="tr-fade-up"
              style={{ animationDelay: "1800ms", strokeWidth: 1.5 }}
            />
          ))}
        </svg>

        {/* Pedido central */}
        <div className="absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2">
          <div className="relative">
            <span className="tr-ring absolute inset-0 rounded-2xl" style={{ backgroundColor: scenario.accent }} />
            <div className="tr-pop relative rounded-2xl bg-white border-2 px-4 py-3 text-center shadow-lg" style={{ borderColor: scenario.accent }}>
              <FileText className="w-5 h-5 mx-auto" style={{ color: scenario.accent }} />
              <p className="text-[11px] font-bold text-slate-900 mt-1 whitespace-nowrap">{scenario.service}</p>
              <p className="text-[10px] font-mono text-slate-400">{scenario.code}</p>
            </div>
          </div>
        </div>

        {/* Profissionais habilitados */}
        {scenario.pros.map((p, i) => (
          <div
            key={p.name}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${nodes[i].x}%`, top: `${nodes[i].y}%` }}
          >
            <div
              className="tr-pop flex items-center gap-2 rounded-xl bg-white border border-slate-200 pl-1.5 pr-3 py-1.5 shadow-md"
              style={{ animationDelay: `${1100 + i * 350}ms` }}
            >
              <Avatar initials={p.initials} accent={scenario.accent} />
              <div className="leading-tight">
                <p className="text-[11px] font-bold text-slate-900 whitespace-nowrap">{p.name}</p>
                <p className="text-[9px] font-semibold text-[#0E7C66] flex items-center gap-0.5 whitespace-nowrap">
                  <BadgeCheck className="w-3 h-3" /> {p.credential}
                </p>
              </div>
            </div>
          </div>
        ))}

        {/* Áreas sem acesso */}
        {scenario.blocked.map((label, i) => (
          <div
            key={label}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${blockedNodes[i].x}%`, top: `${blockedNodes[i].y}%` }}
          >
            <div
              className="tr-fade-up hidden sm:flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-100 border border-dashed border-slate-300 px-2.5 py-1 text-[10px] font-semibold text-slate-400"
              style={{ animationDelay: "1900ms" }}
            >
              <Lock className="w-3 h-3" /> {label} · sem acesso
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ScreenProposals({ scenario }: { scenario: Scenario }) {
  const best = 0;
  return (
    <div className="h-full flex flex-col gap-3">
      <div className="tr-fade-up flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-slate-900">Propostas recebidas</p>
          <p className="text-[10px] text-slate-500">
            {scenario.service} · {scenario.code}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-[#0E7C66] text-[10px] font-bold">
          <span className="h-1.5 w-1.5 rounded-full bg-[#0E7C66] animate-pulse" />
          Ao vivo
        </span>
      </div>
      <div className="space-y-2.5 flex-1">
        {scenario.pros.map((p, i) => (
          <div
            key={p.name}
            className={`tr-slide-in relative rounded-2xl bg-white border p-3 flex items-center gap-3 ${
              i === best ? "border-amber-300 ring-2 ring-amber-100" : "border-slate-200"
            }`}
            style={{ animationDelay: `${300 + i * 500}ms` }}
          >
            <Avatar initials={p.initials} accent={scenario.accent} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-slate-900 truncate">{p.name}</p>
                {i === best && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9px] font-bold">
                    Recomendado
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-500 flex items-center gap-1">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {p.rating} · {p.credential} · {p.eta}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-[#0F4C5C]">{p.price}</p>
              <p className="text-[9px] text-slate-400">IVA incl.</p>
            </div>
          </div>
        ))}
      </div>
      <div className="relative tr-fade-up" style={{ animationDelay: "2000ms" }}>
        <div
          className="tr-press h-11 rounded-xl bg-[#0E7C66] text-white text-sm font-bold flex items-center justify-center gap-2"
          style={{ animationDelay: "3300ms" }}
        >
          <CheckCircle2 className="w-4 h-4" />
          Aceitar proposta de {scenario.pros[best].name.split(" ").slice(-2).join(" ")}
        </div>
        <MousePointer2
          className="tr-cursor absolute right-[30%] top-4 w-5 h-5 text-slate-900 fill-white drop-shadow"
          style={{ animationDelay: "2300ms" }}
        />
      </div>
    </div>
  );
}

function ScreenEscrow({ scenario }: { scenario: Scenario }) {
  const pro = scenario.pros[0];
  const stages = [
    { icon: Wallet, label: "Pago", sub: pro.price },
    { icon: Lock, label: "Retido", sub: "Em garantia" },
    { icon: FileText, label: "Entregue", sub: "Cifrado" },
    { icon: Unlock, label: "Libertado", sub: "Ao profissional" },
  ];
  const stageDelay = 900;

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="tr-fade-up flex items-center justify-between">
        <p className="text-sm font-bold text-slate-900">Pagamento protegido</p>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0E7C66] text-white text-[10px] font-bold">
          <ShieldCheck className="w-3 h-3" /> Garantia Tratei
        </span>
      </div>

      {/* Linha do tempo */}
      <div className="relative rounded-2xl bg-white border border-slate-200 p-4">
        <div className="absolute left-[12.5%] right-[12.5%] top-[34px] h-1 rounded-full bg-slate-100">
          <div
            className="tr-fill h-full rounded-full bg-gradient-to-r from-[#0F4C5C] to-[#0E7C66]"
            style={{ animationDuration: `${stageDelay * 3}ms`, animationDelay: "400ms" }}
          />
        </div>
        <div className="relative grid grid-cols-4">
          {stages.map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="flex flex-col items-center text-center gap-1">
                <span
                  className="tr-pop h-9 w-9 rounded-full bg-[#0E7C66] text-white flex items-center justify-center ring-4 ring-white"
                  style={{ animationDelay: `${400 + i * stageDelay}ms` }}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-bold text-slate-900">{s.label}</span>
                <span className="text-[9px] text-slate-500">{s.sub}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Entrega */}
      <div
        className="tr-fade-up rounded-2xl bg-white border border-slate-200 p-3.5 flex items-center gap-3"
        style={{ animationDelay: `${400 + 2 * stageDelay}ms` }}
      >
        <span className="h-9 w-9 rounded-xl bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center">
          <FileText className="w-4 h-4" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-slate-900 truncate">{scenario.deliverable}</p>
          <p className="text-[10px] text-slate-500">Enviado por {pro.name} · cifrado AES-256</p>
        </div>
        <CheckCircle2 className="w-5 h-5 text-[#0E7C66]" />
      </div>

      {/* Avaliação */}
      <div
        className="tr-fade-up rounded-2xl bg-amber-50 border border-amber-200 p-3.5 flex items-center justify-between"
        style={{ animationDelay: `${400 + 3 * stageDelay + 300}ms` }}
      >
        <p className="text-xs font-bold text-amber-900">Avalie {pro.name}</p>
        <div className="flex gap-0.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star
              key={i}
              className="tr-pop w-4 h-4 fill-amber-400 text-amber-400"
              style={{ animationDelay: `${400 + 3 * stageDelay + 600 + i * 120}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function Avatar({ initials, accent }: { initials: string; accent: string }) {
  return (
    <span
      className="h-8 w-8 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0"
      style={{ backgroundColor: accent }}
    >
      {initials}
    </span>
  );
}
