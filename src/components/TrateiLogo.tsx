import React from "react";

interface TrateiLogoProps {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  /** "light" para fundos escuros (ícone branco, texto branco). */
  tone?: "default" | "light";
  className?: string;
}

/**
 * Logótipo Tratei.pt: a letra "t" desenhada num só traço que termina num
 * visto ("tratei" = resolvido), com um ponto terracota de identidade.
 */
export function TrateiLogo({
  size = "md",
  showWordmark = true,
  tone = "default",
  className = "",
}: TrateiLogoProps) {
  const iconDim = size === "sm" ? 30 : size === "lg" ? 44 : 36;
  const textClass = size === "sm" ? "text-lg" : size === "lg" ? "text-[28px]" : "text-[22px]";
  const light = tone === "light";
  const tile = light ? "#FFFFFF" : "#0F4C5C";
  const mark = light ? "#0F4C5C" : "#FFFFFF";

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="2" width="40" height="40" rx="12" fill={tile} />
        <path
          d="M18 9.5V26.5Q18 32 23.5 30.5L33.5 18.5"
          stroke={mark}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M11.5 15.5H25" stroke={mark} strokeWidth="4" strokeLinecap="round" />
        <circle cx="33.5" cy="11" r="3" fill="#D96B43" />
      </svg>

      {showWordmark && (
        <span
          className={`font-display font-extrabold tracking-[-0.03em] leading-none ${textClass} ${
            light ? "text-white" : "text-slate-900"
          }`}
        >
          tratei
          <span className={`font-semibold ${light ? "text-[#5DCAA5]" : "text-[#0E7C66]"}`}>.pt</span>
        </span>
      )}
      <span className="sr-only">Tratei.pt</span>
    </span>
  );
}
