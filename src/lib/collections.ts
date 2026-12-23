export type Media = { src: string; alt: string; focus?: string; filter?: string };

export type Product = {
  slug: string;
  index: number;
  name: string;
  family: string;
  quote: string;
  notes: string;
  description: string;
  tint: string;
  image: Media;
  cover: Media;
  priceCOP: number;
  salePriceCOP: number | null;
  saleUntil: string | null;
  weightG: number | null;
  available: boolean;
};

export type Collection = {
  slug: string;
  name: string;
  cover: Media;
  products: Product[];
};

export const BRAND = {
  name: "LUMINNI",
  tagline: "La forma del aroma.",
  favicon: "/brand/favicon-signature.svg",
  icon: "/icon.png?v=signature",
  appleIcon: "/apple-icon.png?v=signature",
  whatsapp: "573003117197",
  whatsappDisplay: "300 311 7197",
  instagram: "https://instagram.com/luminni.co",
  instagramHandle: "@luminni.co",
  tiktok: "https://tiktok.com/@luminni.co",
  tiktokHandle: "@luminni.co",
  city: "Colombia",
} as const;

export function allProducts(collections: Collection[]) {
  return collections.flatMap((collection) =>
    collection.products.map((product) => ({ product, collection })),
  );
}

export function findProduct(collections: Collection[], slug: string) {
  return allProducts(collections).find(({ product }) => product.slug === slug);
}

export function featuredMedia(product: Product) {
  return product.image;
}

export function pad(n: number): string {
  return String(n).padStart(2, "0");
}
