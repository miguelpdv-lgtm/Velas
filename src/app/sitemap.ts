import type { MetadataRoute } from "next";
import { allProducts } from "@/lib/collections";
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
    ...allProducts(collections).map(({ product }) => ({
      url: absoluteUrl(`/objetos/${product.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.9,
      images: [product.image, product.cover].map((m) => absoluteUrl(m.src)),
    })),
  ];
}
