import React from "react";

interface CountryFlagProps {
  country: "PT" | "ES";
  className?: string;
}

/**
 * Bandeiras vetoriais SVG (evita o fallback "PT"/"ES" de emojis no Windows).
 */
export function CountryFlag({
  country,
  className = "w-5 h-3.5",
}: CountryFlagProps) {
  if (country === "PT") {
    return (
      <svg
        viewBox="0 0 30 20"
        className={`inline-block rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,0.08)] shrink-0 ${className}`}
        aria-label="Portugal"
      >
        <rect width="12" height="20" fill="#006600" />
        <rect x="12" width="18" height="20" fill="#FF0000" />
        <circle cx="12" cy="10" r="3.8" fill="#FFCC00" />
        <path
          d="M10.2 8.2h3.6v2.2c0 1-.8 1.8-1.8 1.8s-1.8-.8-1.8-1.8V8.2z"
          fill="#FFFFFF"
          stroke="#CC0000"
          strokeWidth="0.7"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 30 20"
      className={`inline-block rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,0.08)] shrink-0 ${className}`}
      aria-label="Espanha"
    >
      <rect width="30" height="5" fill="#AA151B" />
      <rect y="5" width="30" height="10" fill="#F1BF00" />
      <rect y="15" width="30" height="5" fill="#AA151B" />
      <rect x="6.5" y="7.5" width="3.2" height="5" rx="0.8" fill="#AA151B" />
      <rect x="7.3" y="8.5" width="1.6" height="3" fill="#F1BF00" />
    </svg>
  );
}
