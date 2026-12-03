"use client";

import React from "react";
import { CountryFlag } from "./CountryFlag";

export type CountryOption = "PT" | "ES";

interface CountrySelectorProps {
  value: CountryOption;
  onChange: (country: CountryOption) => void;
  size?: "sm" | "md";
  className?: string;
}

export function CountrySelector({
  value,
  onChange,
  size = "md",
  className = "",
}: CountrySelectorProps) {
  const pad = size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-3.5 py-2 text-sm";

  return (
    <div
      className={`grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F1F0EA] border border-[#E2E0D8] ${className}`}
      role="group"
      aria-label="Selecionar país"
    >
      <button
        type="button"
        onClick={() => onChange("PT")}
        className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all cursor-pointer ${pad} ${
          value === "PT"
            ? "bg-white text-[#0F4C5C] shadow-xs ring-1 ring-black/5"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        <CountryFlag country="PT" />
        <span>Portugal</span>
      </button>
      <button
        type="button"
        onClick={() => onChange("ES")}
        className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all cursor-pointer ${pad} ${
          value === "ES"
            ? "bg-white text-[#0F4C5C] shadow-xs ring-1 ring-black/5"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        <CountryFlag country="ES" />
        <span>Espanha</span>
      </button>
    </div>
  );
}
