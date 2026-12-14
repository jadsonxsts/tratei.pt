import { ImageResponse } from "next/og";

export const alt = "Tratei.pt — Ajuda com documentação, imigração e burocracia em Portugal";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Imagem de pré-visualização para partilhas (WhatsApp, Facebook, LinkedIn, X). */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #0F4C5C 0%, #0A3642 55%, #0E7C66 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="72" height="72" viewBox="0 0 44 44" fill="none">
            <rect x="2" y="2" width="40" height="40" rx="12" fill="#FFFFFF" />
            <path d="M18 9.5V26.5Q18 32 23.5 30.5L33.5 18.5" stroke="#0F4C5C" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M11.5 15.5H25" stroke="#0F4C5C" strokeWidth="4" strokeLinecap="round" />
            <circle cx="33.5" cy="11" r="3" fill="#D96B43" />
          </svg>
          <div style={{ display: "flex", fontSize: 52, fontWeight: 800, letterSpacing: -1.5 }}>
            tratei<span style={{ color: "#5DCAA5", fontWeight: 600 }}>.pt</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ display: "flex", fontSize: 68, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, maxWidth: 980 }}>
            A papelada do dia a dia, tratada por quem sabe.
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "rgba(255,255,255,0.85)", maxWidth: 980, lineHeight: 1.3 }}>
            AIMA, NIF, IRS, nacionalidade, diplomas, explicações e apoio académico. Profissionais verificados em Portugal.
          </div>
        </div>

        <div style={{ display: "flex", gap: 14, fontSize: 24, fontWeight: 700 }}>
          {["Pedido grátis", "Profissionais verificados", "Pagamento retido até à entrega"].map((t) => (
            <div
              key={t}
              style={{
                display: "flex",
                padding: "10px 20px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.14)",
                border: "1px solid rgba(255,255,255,0.25)",
              }}
            >
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
