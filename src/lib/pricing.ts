import type { Product } from "./collections";

/** Precio compartido por el catálogo, la bolsa y el cálculo del servidor. */
type Priced = Pick<Product, "priceCOP" | "salePriceCOP" | "saleUntil">;

export function saleActive(product: Priced, now: Date = new Date()): boolean {
  if (product.salePriceCOP === null || product.salePriceCOP >= product.priceCOP) {
    return false;
  }
  return product.saleUntil === null || now < new Date(product.saleUntil);
}

export function unitPrice(product: Priced, now: Date = new Date()): number {
  return saleActive(product, now) ? (product.salePriceCOP as number) : product.priceCOP;
}
