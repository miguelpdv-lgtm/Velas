/**
 * Descuento de lanzamiento.
 *
 * Cada vela cuesta $69.000 COP de lista. Hasta el 31 de octubre de 2026
 * corre un descuento de lanzamiento del 10%; a partir del 1 de noviembre
 * el precio de lista es el que se cobra, sin tocar nada.
 *
 * Un solo número, un solo lugar: BagContext (el carrito), AddToCollection
 * (la ficha de producto) y /api/checkout (lo que de verdad se cobra) leen
 * todos de aquí, igual que ya hacen con quoteShipping en shipping.ts. El
 * servidor sigue siendo la única fuente que importa para el cobro real —
 * esto no es más que el mismo número, calculado en el mismo sitio, para
 * que el carrito nunca le muestre a alguien un total distinto del que
 * termina pagando.
 *
 * Para cambiar la promoción: mover LAUNCH_DISCOUNT_UNTIL, ajustar
 * LAUNCH_DISCOUNT_RATE, o ponerla en 0 para apagarla antes de tiempo.
 */
export const LAUNCH_DISCOUNT_RATE = 0.1;

/** Fin del descuento: 31 de octubre de 2026, 23:59 hora de Colombia (UTC-5). */
export const LAUNCH_DISCOUNT_UNTIL = new Date("2026-11-01T05:00:00Z");

export function launchDiscountActive(now: Date = new Date()): boolean {
  return now < LAUNCH_DISCOUNT_UNTIL;
}

export function launchPrice(priceCOP: number, now: Date = new Date()): number {
  if (!launchDiscountActive(now)) return priceCOP;
  return Math.round(priceCOP * (1 - LAUNCH_DISCOUNT_RATE));
}
