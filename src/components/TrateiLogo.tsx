import React from "react";

interface TrateiLogoProps {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  className?: string;
}

/**
 * Logótipo minimalista do Tratei.pt:
 * Selo geométrico arredondado (confiança/verificação) combinando o monograma "T"
 * com um visto de confirmação ("Tratei / resolvido") e acento terracota (Portugal contemporâneo).
 */
export function TrateiLogo({
  size = "md",
  showWordmark = true,
  className = "",
}: TrateiLogoProps) {
  const iconDim = size === "sm" ? 30 : size === "lg" ? 44 : 36;
  const textClass =
    size === "sm"
      ? "text-lg"
      : size === "lg"
        ? "text-2xl"
        : "text-xl";

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="trateiGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0F4C5C" />
            <stop offset="1" stopColor="#0E7C66" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="36" rx="11" fill="url(#trateiGrad)" />
        {/* Monograma T minimalista */}
        <path
          d="M11 13.5H24.5"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M17.5 13.5V27.5"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Visto minimalista de resolução / verificação */}
        <path
          d="M22.5 23.2L25.6 26.3L31.2 19.5"
          stroke="#F59E0B"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Ponto terracota de identidade PT */}
        <circle cx="29.5" cy="12.5" r="2.3" fill="#D96B43" />
      </svg>

      {showWordmark && (
        <span className={`font-display font-bold tracking-tight text-slate-900 ${textClass}`}>
          Tratei<span className="text-[#0E7C66] font-semibold">.pt</span>
        </span>
      )}
    </span>
  );
}
