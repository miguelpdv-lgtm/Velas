import type { Metadata, Viewport } from "next";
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
    "Mip Candles creates candles inspired by characters, places, memories and stories. Every collection opens a new world. Every flame tells a story.",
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
  themeColor: "#0C0C0B",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    /* The font variables must live on :root — globals.css composes the
       stacks there, and a custom property that references an undefined one
       resolves to invalid at that level. */
    <html
      lang="en"
      className={`${bodoni.variable} ${sans.variable} ${mono.variable}`}
    >
      <body data-locked="false">
        <BagProvider>
          <Nav />
          <main id="content">{children}</main>
          <Footer />
          <BagDrawer />
        </BagProvider>
      </body>
    </html>
  );
}
