import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/home-content";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Áreas privadas e links pessoais de acompanhamento não devem ser indexados
      disallow: [
        "/api/",
        "/admin",
        "/acompanhar",
        "/cliente",
        "/solicitacoes",
        "/profissional/painel",
        "/verificar-email",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
