import type { MetadataRoute } from "next";
import { allProducts, collections } from "@/lib/collections";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "",
    "/colecciones",
    "/manifiesto",
    "/contacto",
    "/envios",
  ];

  return [
    ...staticRoutes.map((path) => ({
      url: `${site}${path}`,
      changeFrequency: "monthly" as const,
      priority: path === "" ? 1 : 0.7,
    })),
    ...collections.map((c) => ({
      url: `${site}/colecciones/${c.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...allProducts().map(({ product }) => ({
      url: `${site}/objetos/${product.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
  ];
}
