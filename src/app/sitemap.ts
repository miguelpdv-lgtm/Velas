import type { MetadataRoute } from "next";
import { allProducts, productShots } from "@/lib/collections";
import { getCatalog } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const collections = await getCatalog();

  const staticRoutes: { path: string; priority: number }[] = [
    { path: "/", priority: 1 },
    { path: "/colecciones", priority: 0.8 },
    { path: "/manifiesto", priority: 0.5 },
    { path: "/envios", priority: 0.5 },
    { path: "/contacto", priority: 0.5 },
  ];

  return [
    ...staticRoutes.map(({ path, priority }) => ({
      url: absoluteUrl(path),
      changeFrequency: "weekly" as const,
      priority,
    })),
    ...collections.map((c) => ({
      url: absoluteUrl(`/colecciones/${c.slug}`),
      changeFrequency: "weekly" as const,
      priority: c.status === "current" ? 0.9 : 0.6,
      images: [absoluteUrl(c.cover.src)],
    })),
    ...allProducts(collections).map(({ product }) => ({
      url: absoluteUrl(`/objetos/${product.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.9,
      images: productShots(product).map((m) => absoluteUrl(m.src)),
    })),
  ];
}
