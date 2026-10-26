import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { unstable_cache } from "next/cache";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  allProducts as allProductsIn,
  findProduct as findProductIn,
  getCollection as getCollectionIn,
  getCurrentCollection as getCurrentCollectionIn,
  getUpcomingCollection as getUpcomingCollectionIn,
  locateProduct as locateProductIn,
  type Collection,
  type Media,
  type ObjectSpec,
  type Product,
  type ThemeId,
} from "./collections";

/**
 * El catálogo, leído de Supabase.
 *
 * Las páginas se sirven ya generadas desde la CDN y se regeneran cada 60
 * segundos (ISR, `revalidate` en app/layout.tsx); la consulta a Supabase
 * se guarda lo mismo (`unstable_cache`). Así nadie espera a la base al
 * entrar, y un cambio de precio o de texto en `collections`/`products` se
 * ve como mucho un minuto después, sin desplegar.
 *
 * Lo que se cobra nunca sale de esa copia: /api/checkout usa
 * `getCatalogFresh()`, que lee la base en el momento.
 *
 * `cache()` hace que, dentro de una misma petición, el layout, la página y
 * generateMetadata compartan una sola lectura.
 *
 * A diferencia de orders.ts, aquí no hay modo degradado: sin catálogo no
 * hay tienda que enseñar, así que un fallo de configuración o de red se
 * lanza y lo atiende la página de error de Next.
 */

let client: SupabaseClient | undefined;

function getClient(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "[luminni] Supabase sin configurar: faltan SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY para leer el catálogo.",
    );
  }
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

type ProductRow = {
  slug: string;
  index: number;
  name: string;
  display_top: string;
  display_em: string;
  alias: string;
  inspiration: string;
  quote: string;
  scent: string;
  scent_description: string;
  notes: Product["notes"];
  story: string[];
  object_specs: ObjectSpec[];
  price_cop: number;
  sale_price_cop: number | null;
  sale_until: string | null;
  weight_g: number;
  image: Media;
  gallery: Media[] | null;
  featured_shot: number | null;
  tint: string;
  active: boolean;
};

type CollectionRow = {
  slug: string;
  name: string;
  year: number;
  number: string;
  status: Collection["status"];
  theme: ThemeId;
  title_top: string;
  title_em: string;
  intro: string;
  accent: string;
  cover: Media;
  sort_order: number;
  products: ProductRow[] | null;
};

function toProduct(row: ProductRow): Product {
  return {
    slug: row.slug,
    index: row.index,
    name: row.name,
    display: { top: row.display_top, em: row.display_em },
    alias: row.alias,
    inspiration: row.inspiration,
    quote: row.quote,
    scent: row.scent,
    scentDescription: row.scent_description,
    notes: row.notes,
    story: row.story,
    object: row.object_specs,
    priceCOP: row.price_cop,
    salePriceCOP: row.sale_price_cop,
    saleUntil: row.sale_until,
    weightG: row.weight_g,
    image: row.image,
    gallery: row.gallery ?? [],
    featuredShot: row.featured_shot ?? 0,
    tint: row.tint,
  };
}

function toCollection(row: CollectionRow): Collection {
  return {
    slug: row.slug,
    name: row.name,
    year: row.year,
    number: row.number,
    status: row.status,
    theme: row.theme,
    title: { top: row.title_top, em: row.title_em },
    intro: row.intro,
    accent: row.accent,
    cover: row.cover,
    products: (row.products ?? [])
      .filter((p) => p.active)
      .sort((a, b) => a.index - b.index)
      .map(toProduct),
  };
}

async function readCatalog(): Promise<Collection[]> {
  const { data, error } = await getClient()
    .from("collections")
    .select("*, products(*)")
    .order("sort_order");

  if (error) {
    throw new Error(`[luminni] no se pudo leer el catálogo: ${error.message}`);
  }

  return (data as CollectionRow[]).map(toCollection);
}

/** El catálogo como se lee hace como mucho 60 segundos. */
const readCatalogCached = unstable_cache(readCatalog, ["catalog"], {
  revalidate: 60,
  tags: ["catalog"],
});

/** Para pintar páginas: la copia de hasta 60 segundos. */
export const getCatalog = cache(async (): Promise<Collection[]> => readCatalogCached());

/** Para cobrar: siempre lo que dice la base en este momento. */
export const getCatalogFresh = cache(async (): Promise<Collection[]> => {
  await connection();
  return readCatalog();
});

/* Los mismos accesores de collections.ts, ya con el catálogo cargado. */

export async function getCurrentCollection() {
  return getCurrentCollectionIn(await getCatalog());
}

export async function getUpcomingCollection() {
  return getUpcomingCollectionIn(await getCatalog());
}

export async function getCollection(slug: string) {
  return getCollectionIn(await getCatalog(), slug);
}

export async function locateProduct(slug: string) {
  return locateProductIn(await getCatalog(), slug);
}

export async function allProducts() {
  return allProductsIn(await getCatalog());
}

export async function findProduct(slug: string) {
  return findProductIn(await getCatalog(), slug);
}
