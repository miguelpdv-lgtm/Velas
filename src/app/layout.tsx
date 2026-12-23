import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { AnalyticsListeners } from "@/components/AnalyticsListeners";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { BagDrawer } from "@/components/BagDrawer";
import { BagProvider } from "@/context/BagContext";
import { BRAND } from "@/lib/collections";
import { getCatalog } from "@/lib/catalog";
import { INDEXABLE, SITE_URL, absoluteUrl } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
const DEFAULT_SHARE_IMAGE = "/brand/og-luminni.png";
const DESCRIPTION =
  "Descubre la colección Signature de LUMINNI. Cuatro velas aromáticas para el hogar con notas dulces, frescas, florales y ahumadas. Envíos en Colombia.";

export const revalidate = 60;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: BRAND.name,
  icons: {
    // Next.js incluye favicon.ico automáticamente. El SVG va al final para los navegadores modernos.
    icon: [
      { url: BRAND.icon, type: "image/png", sizes: "512x512" },
      { url: BRAND.favicon, type: "image/svg+xml", sizes: "any" },
    ],
    apple: [{ url: BRAND.appleIcon, type: "image/png", sizes: "180x180" }],
  },
  title: {
    default: `${BRAND.name} — Velas aromáticas para el hogar`,
    template: `%s — ${BRAND.name}`,
  },
  description: DESCRIPTION,
  keywords: [
    "velas",
    "velas aromáticas",
    "velas artesanales",
    "velas de colección",
    "velas hechas a mano",
    "velas Colombia",
    "regalos",
    BRAND.name,
  ],
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: BRAND.name,
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description: DESCRIPTION,
    images: [{ url: DEFAULT_SHARE_IMAGE, width: 1200, height: 630, alt: BRAND.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description: DESCRIPTION,
    images: [DEFAULT_SHARE_IMAGE],
  },
  robots: INDEXABLE
    ? {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true, "max-image-preview": "large" },
      }
    : { index: false, follow: false },
  // Search Console: el código del método "etiqueta HTML", sin la etiqueta.
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
};

/** La marca para Google: quién vende, dónde y por dónde se la encuentra. */
const ORGANIZATION = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "OnlineStore",
      "@id": `${SITE_URL}/#organization`,
      name: BRAND.name,
      url: SITE_URL,
      logo: absoluteUrl("/logo-mark.png"),
      image: absoluteUrl(DEFAULT_SHARE_IMAGE),
      description: DESCRIPTION,
      slogan: BRAND.tagline,
      address: { "@type": "PostalAddress", addressCountry: "CO" },
      areaServed: { "@type": "Country", name: "Colombia" },
      currenciesAccepted: "COP",
      sameAs: [BRAND.instagram, BRAND.tiktok],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: BRAND.name,
      url: SITE_URL,
      inLanguage: "es-CO",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export const viewport: Viewport = {
  themeColor: "#F8F5EF",
  colorScheme: "light",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const catalog = await getCatalog();

  return (
    <html lang="es-CO">
      <head>
        <link
          rel="preload"
          href="/signature/fonts/bodoni.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/signature/fonts/dm.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <JsonLd data={ORGANIZATION} />
      </head>
      <body data-locked="false">
        <BagProvider catalog={catalog}>
          <Nav />
          <main id="content">{children}</main>
          <Footer />
          <BagDrawer />
        </BagProvider>
        {/* Visitas por página en el panel de Vercel (Analytics). */}
        {process.env.VERCEL && <Analytics />}
        {process.env.VERCEL && <AnalyticsListeners />}
      </body>
    </html>
  );
}
