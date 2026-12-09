import type { Metadata } from "next";
import { HomeContent } from "@/components/home/HomeContent";
import {
  CONTACT_EMAIL,
  FAQ_ITEMS,
  HOME_DESCRIPTION,
  HOME_KEYWORDS,
  HOME_TITLE,
  SITE_NAME,
  SITE_URL,
} from "@/lib/home-content";
import { SERVICE_AREAS } from "@/lib/service-areas";

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  keywords: HOME_KEYWORDS,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
  },
};

/** Dados estruturados (schema.org) para os motores de pesquisa. */
function buildJsonLd() {
  const org = {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/icon.svg`,
    email: CONTACT_EMAIL,
    areaServed: [
      { "@type": "Country", name: "Portugal" },
      { "@type": "Country", name: "Espanha" },
    ],
    description: HOME_DESCRIPTION,
  };

  const website = {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    inLanguage: "pt-PT",
    publisher: { "@id": `${SITE_URL}/#organization` },
  };

  const services = {
    "@type": "ItemList",
    name: "Áreas de serviço do Tratei.pt",
    itemListElement: SERVICE_AREAS.map((area, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Service",
        name: area.name,
        description: area.tagline,
        provider: { "@id": `${SITE_URL}/#organization` },
        areaServed: ["PT", "ES"],
        url: `${SITE_URL}/pedir-orcamento?area=${area.id}`,
      },
    })),
  };

  const faq = {
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  return {
    "@context": "https://schema.org",
    "@graph": [org, website, services, faq],
  };
}

export default function HomePage() {
  // Escapa "<" para que o JSON nunca feche a tag <script>
  const jsonLd = JSON.stringify(buildJsonLd()).replace(/</g, "\\u003c");
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <HomeContent />
    </>
  );
}
