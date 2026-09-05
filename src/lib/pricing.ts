/**
 * Descuento de preventa.
 *
 * Mientras la colección no se ha lanzado oficialmente (31 de octubre de
 * 2026), comprar es una apuesta anticipada, y se premia como tal: 15% de
 * descuento en el precio de lista.
 *
 * Un solo número, un solo lugar: BagContext (el carrito), AddToCollection
 * (la ficha de producto) y /api/checkout (lo que de verdad se cobra) leen
 * todos de aquí, igual que ya hacen con quoteShipping en shipping.ts. El
 * servidor sigue siendo la única fuente que importa para el cobro real —
 * esto no es más que el mismo número, calculado en el mismo sitio, para
 * que el carrito nunca le muestre a alguien un total distinto del que
 * termina pagando.
 *
 * Apagar la promoción cuando la colección se lance es cambiar esta
 * constante a 0 — no hace falta tocar nada más.
 */
export const PREORDER_DISCOUNT_RATE = 0.15;

export function preorderPrice(priceCOP: number): number {
  return Math.round(priceCOP * (1 - PREORDER_DISCOUNT_RATE));
}
