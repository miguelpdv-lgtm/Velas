import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { AnalyticsListeners } from "@/components/AnalyticsListeners";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { BagDrawer } from "@/components/BagDrawer";
import { BagProvider } from "@/context/BagContext";
import { Intro, INTRO_BOOT_SCRIPT } from "@/components/Intro";
import { TikTokPixel, TIKTOK_PIXEL_SCRIPT } from "@/components/TikTokPixel";
import { BRAND } from "@/lib/collections";
import { getCatalog } from "@/lib/catalog";
import { INDEXABLE, SITE_URL, absoluteUrl } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { REVEAL_BOOT_SCRIPT } from "@/components/Motion";

const DEFAULT_SHARE_IMAGE = "/colecciones/hero-pc-v2.jpg";

/** High-contrast editorial serif. The whole identity rests on it. */
const bodoni = Bodoni_Moda({
  variable: "--font-bodoni",
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  // Evita que los titulares cambien de forma visible cuando termina de cargar
  // la fuente de Google.
  display: "block",
});

const sans = Geist({
  variable: "--font-sans-stack",
  subsets: ["latin"],
  display: "block",
});

/** Mono carries the collection numbering — the collectable part of the system. */
const mono = Geist_Mono({
  variable: "--font-mono-stack",
  subsets: ["latin"],
  display: "block",
});

const DESCRIPTION =
  "Velas de colección inspiradas en personajes, lugares, recuerdos e historias. Cada colección abre un mundo nuevo. Hechas a mano en Colombia, con envíos a todo el país.";

/**
 * Las páginas se sirven generadas desde la CDN y se regeneran cada 60
 * segundos con el catálogo de Supabase (ver lib/catalog.ts). La
 * confirmación de pago y el checkout siguen siendo dinámicos.
 */
export const revalidate = 60;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: BRAND.name,
  title: {
    default: `${BRAND.name} — Velas de colección hechas a mano en Colombia`,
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
    images: [{ url: DEFAULT_SHARE_IMAGE, width: 2400, height: 1350, alt: BRAND.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description: DESCRIPTION,
    images: [DEFAULT_SHARE_IMAGE],
  },
  robots: INDEXABLE
    ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } }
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
  themeColor: "#E9E4DA",
  colorScheme: "light",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const catalog = await getCatalog();

  return (
    /* The font variables must live on :root — globals.css composes the
       stacks there, and a custom property that references an undefined one
       resolves to invalid at that level. */
    <html
      lang="es"
      className={`${bodoni.variable} ${sans.variable} ${mono.variable}`}
      // El script de la entrada marca data-intro antes de hidratar.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_BOOT_SCRIPT }} />
        <script id="tiktok-pixel" dangerouslySetInnerHTML={{ __html: TIKTOK_PIXEL_SCRIPT }} />
        <JsonLd data={ORGANIZATION} />
      </head>
      <body data-locked="false">
        <Intro />
        <TikTokPixel />
        <BagProvider catalog={catalog}>
          <Nav />
          <main id="content">{children}</main>
          <Footer />
          <BagDrawer />
        </BagProvider>
        {/* Visitas por página en el panel de Vercel (Analytics). */}
        <Analytics />
        <AnalyticsListeners />
        <script dangerouslySetInnerHTML={{ __html: REVEAL_BOOT_SCRIPT }} />
      </body>
    </html>
  );
}
