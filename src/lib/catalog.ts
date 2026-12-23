import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { findProduct as lookup, type Collection } from "./collections";
import signature from "./signature.json";

type Offer = {
  slug: string;
  active: boolean;
  name: string;
  quote: string;
  scent_description: string;
  notes: { list?: string };
  image: { src: string; alt: string } | null;
  gallery: { src: string; alt: string }[];
  price_cop: number;
  sale_price_cop: number | null;
  sale_until: string | null;
  weight_g: number | null;
};

async function readCatalog(): Promise<Collection[]> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // El catálogo de prueba solo admite el checkout simulado.
  const demo =
    !url &&
    !key &&
    !process.env.BOLD_SECRET_KEY &&
    !process.env.NEXT_PUBLIC_BOLD_API_KEY &&
    process.env.VERCEL_ENV !== "production";
  let offers: Offer[] = [];
  if (url && key) {
    const db = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await db
      .from("products")
      .select(
        "slug,active,name,quote,scent_description,notes,image,gallery,price_cop,sale_price_cop,sale_until,weight_g",
      )
      .eq("collection_slug", "signature");
    if (error) throw new Error(error.message);
    offers = data;
  }
  return [
    {
      name: "Signature",
      slug: "signature",
      cover: {
        src: "/signature/coleccion.webp",
        alt: "Las cuatro velas de la colección Signature",
      },
      products: signature.map((item, i) => {
        const offer = offers.find((row) => row.slug === item.slug);
        return {
          ...item,
          index: i + 1,
          name: offer?.name || item.name,
          quote: offer?.quote || item.quote,
          description: offer?.scent_description || item.description,
          notes: offer?.notes?.list || item.notes,
          image: offer?.image ?? {
            src: `/signature/${item.slug}.webp`,
            alt: `Vela aromática ${item.name} de LUMINNI`,
          },
          cover: offer?.gallery?.[0] ?? {
            src: `/signature/${item.slug}-cover.webp`,
            alt: `${item.name} · ${item.notes}`,
          },
          priceCOP: offer?.price_cop ?? (demo ? 54900 : 0),
          salePriceCOP: offer?.sale_price_cop ?? null,
          saleUntil: offer?.sale_until ?? null,
          weightG: offer?.weight_g || null,
          available: demo || !!offer?.active,
        };
      }),
    },
  ];
}

const cached = unstable_cache(readCatalog, ["catalog-signature"], {
  revalidate: 60,
  tags: ["catalog"],
});
export const getCatalog = cache(async () => cached());
export async function getCatalogFresh() {
  await connection();
  return readCatalog();
}
export async function findProduct(slug: string) {
  return lookup(await getCatalog(), slug);
}
