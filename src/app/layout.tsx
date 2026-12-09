import type { Metadata, Viewport } from "next";
import "@fontsource-variable/source-serif-4/opsz.css";
import "@fontsource-variable/figtree";
import "./globals.css";
import { brand, appUrl } from "@/config/brand";
import { getLocale } from "@/lib/i18n";

// Alle Seiten hängen von Sitzung, Sprache oder Live-Verfügbarkeit ab.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: { default: `${brand.name} – ${brand.claim.de}`, template: `%s · ${brand.name}` },
  description:
    "Geführte Wanderungen, Workshops, Genuss-Erlebnisse und kostenlose Gemeinschaftstreffen im Allgäu – einfach finden und Platz reservieren.",
  applicationName: brand.name,
  openGraph: { type: "website", siteName: brand.name, locale: "de_DE", images: ["/demo/hero-wandergruppe.jpg"] },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#24473A",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body className="min-h-dvh">
        <a href="#inhalt" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-paper focus:px-4 focus:py-2">
          Zum Inhalt springen
        </a>
        {children}
      </body>
    </html>
  );
}
