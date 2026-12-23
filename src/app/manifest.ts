import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/collections";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND.name,
    short_name: BRAND.name,
    description: BRAND.tagline,
    lang: "es-CO",
    start_url: "/",
    display: "standalone",
    background_color: "#F8F5EF",
    theme_color: "#F8F5EF",
    icons: [
      { src: BRAND.favicon, type: "image/svg+xml", sizes: "any" },
      { src: BRAND.icon, type: "image/png", sizes: "512x512" },
      { src: BRAND.appleIcon, type: "image/png", sizes: "180x180" },
    ],
  };
}
