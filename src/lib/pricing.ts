import type { Product } from "./collections";

/**
 * Precio de venta.
 *
 * El precio de lista y la oferta viven en la tabla `products` de Supabase:
 * `price_cop` es el de lista, `sale_price_cop` el precio con descuento y
 * `sale_until` hasta cuándo corre (hoy: $79.000 tachado y $59.900 como
 * precio de lanzamiento, sin fecha de fin). Si se pone una fecha, pasada
 * esa fecha se cobra el de lista sin tocar nada; para cambiar la promoción
 * se edita la fila, no el código.
 *
 * Un solo cálculo, un solo lugar: BagContext (el carrito), AddToCart
 * (la ficha de producto) y /api/checkout (lo que de verdad se cobra) pasan
 * todos por aquí, igual que ya hacen con quoteShipping en shipping.ts. El
 * servidor sigue siendo la única fuente que importa para el cobro real —
 * esto es el mismo número, calculado en el mismo sitio, para que el
 * carrito nunca le muestre a alguien un total distinto del que termina
 * pagando.
 */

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
