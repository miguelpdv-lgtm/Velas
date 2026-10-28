/**
 * LUMINNI — sistema de contenido.
 *
 * Aquí viven la forma del catálogo y las utilidades que lo recorren, no el
 * catálogo: colecciones y velas salen de Supabase en cada visita (ver
 * catalog.ts y la migración 20261015000000_catalog_live). Una colección
 * nueva es una fila nueva en `collections`; cada página, ruta, numeración y
 * color de acento sale de ahí. Nada de Halloween está escrito en la
 * interfaz.
 *
 * Este archivo no importa nada del servidor a propósito: el carrito y la
 * confirmación de pago son componentes de cliente y también lo usan.
 *
 * Los nombres de producto se mantienen en inglés (son los nombres del
 * personaje); todo lo demás va en español.
 */

export type ObjectSpec = {
  label: string;
  value: string;
};

/** Una fotografía del catálogo. Todas locales, en /public. */
export type Media = {
  src: string;
  /** object-position. Dónde queda el motivo al recortar. Ej: "58% center". */
  focus?: string;
  /** Filtro CSS opcional, para acercar la foto al tono de la colección. */
  filter?: string;
  /**
   * Cómo se enseña **en el escenario de su página de producto**, y solo
   * ahí: en la rejilla, el índice y el carrito la foto siempre recorta,
   * porque esos huecos son de proporción fija y un `contain` solo mete
   * franjas vacías.
   *
   * Por defecto recorta. `contain` la enseña entera, que es lo que
   * necesitan las fotografías cuadradas: la franja apaisada del escenario
   * se comía medio objeto.
   */
  stageFit?: "cover" | "contain";
  alt: string;
  /**
   * Variante vertical, para cuando el hueco es más alto que ancho. No es
   * un recorte: es la misma escena recompuesta, porque en un móvil el
   * encuadre apaisado deja el motivo cortado por los lados. Solo la usa la
   * portada, y solo si está; sin ella se recorta la apaisada como siempre.
   */
  portrait?: { src: string; focus?: string };
};

export type Product = {
  /** Slug de URL, único en todo el catálogo. */
  slug: string;
  /** Posición dentro de su colección. Alimenta el "01 / 04". */
  index: number;
  name: string;
  /** El nombre partido en dos líneas: la segunda va en itálica. */
  display: { top: string; em: string };
  /** El nombre del personaje en español, entre comillas. */
  alias: string;
  /** De dónde viene el personaje. */
  inspiration: string;
  /** La frase del personaje. Su razón de existir. */
  quote: string;
  /** Nombre de la fragancia. */
  scent: string;
  /** Descripción olfativa. */
  scentDescription: string;
  notes: { salida: string; corazon: string; fondo: string };
  /** El relato del personaje. */
  story: string[];
  object: ObjectSpec[];
  /** Precio de lista. */
  priceCOP: number;
  /** Precio con descuento, si hay oferta. Ver pricing.ts. */
  salePriceCOP: number | null;
  /** Fin de la oferta, en ISO. Null: la oferta no vence. */
  saleUntil: string | null;
  /** Peso aproximado de la vela, en gramos. */
  weightG: number;
  /** La fotografía del personaje. Abre la página, a sangre. */
  image: Media;
  /** Las demás vistas de la vela: perfil y cenital. */
  gallery: Media[];
  /**
   * Cuál de [image, ...gallery] es la portada: la que se ve en las listas
   * y con la que abre su página. Ver `featuredMedia`.
   */
  featuredShot: number;
  /** Tinte del personaje: tiñe halos, fondos y acentos de su página. */
  tint: string;
};

/** Valores válidos de data-theme — ver [data-theme="..."] en globals.css. */
export type ThemeId = "obsidian" | "dusk" | "bone" | "clay" | "ember" | "christmas";

/** Temas de fondo oscuro — el resto (bone, clay, christmas) es de fondo claro. */
const DARK_THEMES: ThemeId[] = ["obsidian", "dusk", "ember"];

/** La navbar necesita saber esto para el texto sin fondo, antes del scroll. */
export function isDarkTheme(theme: ThemeId): boolean {
  return DARK_THEMES.includes(theme);
}

export type Collection = {
  slug: string;
  /** "HALLOWEEN" */
  name: string;
  year: number;
  /** Número de la colección en el archivo de LUMINNI: 01, 02, 03... */
  number: string;
  status: "current" | "upcoming" | "archive";
  /**
   * data-theme del hero, el detalle, sus productos y su StoryBand. Cada
   * colección elige su propio ánimo — Halloween es oscura a propósito, pero
   * eso no debería quedarse fijo cuando la colección cambie (Christmas,
   * y lo que venga después, atemporal, puede ser mucho más clara).
   */
  theme: ThemeId;
  /** Titular editorial, partido en dos líneas. */
  title: { top: string; em: string };
  intro: string;
  /** Color de acento. Cambia por colección; los neutros nunca. */
  accent: string;
  /** Imagen de portada: hero, índice de colecciones y teaser. */
  cover: Media;
  products: Product[];
};

export const BRAND = {
  name: "LUMINNI",
  tagline: "Objetos de otros mundos.",
  manifesto: [
    "LUMINNI crea velas inspiradas en personajes, lugares, recuerdos e historias.",
    "Cada colección abre un mundo nuevo. Cada llama cuenta una historia.",
  ],
  /**
   * No hay correo de atención: el contacto es por WhatsApp o por mensaje
   * directo en Instagram o TikTok.
   */
  whatsapp: "573003117197",
  whatsappDisplay: "300 311 7197",
  instagram: "https://instagram.com/luminni.co",
  instagramHandle: "@luminni.co",
  tiktok: "https://tiktok.com/@luminni.co",
  tiktokHandle: "@luminni.co",
  city: "Colombia",
} as const;

/* ------------------------------------------------------------------ */
/* Accesores                                                           */
/* ------------------------------------------------------------------ */

/*
 * Todas reciben el catálogo ya cargado: en el servidor lo pasa catalog.ts,
 * en el navegador lo pasa el BagProvider.
 */

export function getCurrentCollection(collections: Collection[]): Collection {
  return collections.find((c) => c.status === "current") ?? collections[0];
}

export function getUpcomingCollection(
  collections: Collection[],
): Collection | undefined {
  return collections.find((c) => c.status === "upcoming");
}

export function getCollection(
  collections: Collection[],
  slug: string,
): Collection | undefined {
  return collections.find((c) => c.slug === slug);
}

export type LocatedProduct = {
  product: Product;
  collection: Collection;
  /** "HALLOWEEN · 01 / 04" */
  ref: string;
  /** "01 / 04" */
  position: string;
  prev: Product;
  next: Product;
};

export function locateProduct(
  collections: Collection[],
  slug: string,
): LocatedProduct | undefined {
  for (const collection of collections) {
    const i = collection.products.findIndex((p) => p.slug === slug);
    if (i === -1) continue;
    const list = collection.products;
    return {
      product: list[i],
      collection,
      ref: `${collection.name} · ${pad(list[i].index)} / ${pad(list.length)}`,
      position: `${pad(list[i].index)} / ${pad(list.length)}`,
      prev: list[(i - 1 + list.length) % list.length],
      next: list[(i + 1) % list.length],
    };
  }
  return undefined;
}

export function allProducts(
  collections: Collection[],
): { product: Product; collection: Collection }[] {
  return collections.flatMap((collection) =>
    collection.products.map((product) => ({ product, collection })),
  );
}

export function findProduct(collections: Collection[], slug: string) {
  return allProducts(collections).find((entry) => entry.product.slug === slug);
}

/** Todas las fotos de la vela, en el orden de su galería. */
export function productShots(product: Product): Media[] {
  return [product.image, ...product.gallery];
}

/** La foto que representa a la vela en rejillas, bolsa y checkout. */
export function featuredMedia(product: Product): Media {
  return productShots(product)[product.featuredShot] ?? product.image;
}

/** 1 -> "01". La numeración es parte de la identidad, así que vive aquí. */
export function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** "HALLOWEEN · 2026" */
export function collectionLabel(c: Collection): string {
  return `${c.name} · ${c.year}`;
}

/** "HALLOWEEN · 01" */
export function productRef(c: Collection, p: Product): string {
  return `${c.name} · ${pad(p.index)}`;
}
