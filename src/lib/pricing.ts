/**
 * Descuento de lanzamiento.
 *
 * Cada vela cuesta $79.000 COP de lista. Hasta el 31 de octubre de 2026
 * corre un descuento de lanzamiento de $10.000 — la vela queda en $69.000;
 * a partir del 1 de noviembre el precio de lista es el que se cobra, sin
 * tocar nada.
 *
 * El descuento es un monto fijo y no un porcentaje a propósito: los dos
 * precios son números redondos que la marca comunica tal cual ($79.000
 * tachado, $69.000 al lado), y el porcentaje que los une — 12,66% — no se
 * puede decir en voz alta. Restar también se porta bien si algún día un
 * objeto cuesta distinto: sigue siendo el mismo descuento para todos.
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
 * LAUNCH_DISCOUNT_COP, o ponerlo en 0 para apagarla antes de tiempo.
 */

/** Lo que se le quita a cada vela durante el lanzamiento, en COP. */
export const LAUNCH_DISCOUNT_COP = 10000;

/** Fin del descuento: 31 de octubre de 2026, 23:59 hora de Colombia (UTC-5). */
export const LAUNCH_DISCOUNT_UNTIL = new Date("2026-11-01T05:00:00Z");

export function launchDiscountActive(now: Date = new Date()): boolean {
  return now < LAUNCH_DISCOUNT_UNTIL;
}

export function launchPrice(priceCOP: number, now: Date = new Date()): number {
  if (!launchDiscountActive(now)) return priceCOP;
  return Math.max(0, priceCOP - LAUNCH_DISCOUNT_COP);
}
