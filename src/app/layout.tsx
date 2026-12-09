import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { TrateiLogo } from "@/components/TrateiLogo";
import { CONTACT_EMAIL, HOME_DESCRIPTION, HOME_TITLE, SITE_NAME, SITE_URL } from "@/lib/home-content";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: HOME_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: HOME_DESCRIPTION,
  openGraph: {
    siteName: SITE_NAME,
    locale: "pt_PT",
    type: "website",
  },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-PT" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-[#E6E4DD] bg-white mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <TrateiLogo size="sm" />
              <p className="text-xs text-slate-600 leading-relaxed">
                O Tratei.pt é uma plataforma de intermediação que ajuda imigrantes, estudantes e residentes a tratar da documentação do dia a dia em Portugal e em Espanha. Os serviços são prestados por profissionais independentes e verificados. Valores apresentados em euros (€), com indicação do IVA aplicável.
              </p>
              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1 inline-block">
                Aviso MVP: Todos os textos legais e cláusulas contratuais encontram-se marcados como &ldquo;a validar por advogado&rdquo;.
              </p>
            </div>
            <div className="text-xs text-slate-500 space-y-1">
              <p>
                <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-[#0F4C5C]">
                  {CONTACT_EMAIL}
                </a>
              </p>
              <p>Portugal e Espanha · Euros (€) · RGPD</p>
              <p>© {new Date().getFullYear()} Tratei.pt</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
