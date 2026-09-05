import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Bodoni_Moda, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { BagDrawer } from "@/components/BagDrawer";
import { BagProvider } from "@/context/BagContext";
import { BRAND } from "@/lib/collections";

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

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${BRAND.name} — ${BRAND.tagline}`,
    template: `%s — ${BRAND.name}`,
  },
  description:
    "Luminni creates candles inspired by characters, places, memories and stories. Every collection opens a new world. Every flame tells a story.",
  openGraph: {
    type: "website",
    siteName: BRAND.name,
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description:
      "Collections of scented objects, numbered and released like editions. Handmade in Colombia.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#E9E4DA",
  colorScheme: "light",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // La puerta de «próximamente» se sirve sin nav, pie ni bolsa: no hay a
  // dónde navegar todavía. El middleware la marca con esta cabecera.
  const enLaPuerta = (await headers()).get("x-luminni-gate") === "1";

  return (
    /* The font variables must live on :root — globals.css composes the
       stacks there, and a custom property that references an undefined one
       resolves to invalid at that level. */
    <html
      lang="en"
      className={`${bodoni.variable} ${sans.variable} ${mono.variable}`}
    >
      <body data-locked="false">
        {enLaPuerta ? (
          children
        ) : (
          <BagProvider>
            <Nav />
            <main id="content">{children}</main>
            <Footer />
            <BagDrawer />
          </BagProvider>
        )}
      </body>
    </html>
  );
}
