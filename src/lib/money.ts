/** Colombian peso helpers. Amounts are handled as integer COP everywhere. */

const COP = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** 72000 -> "$ 72.000" */
export function formatCOP(amount: number): string {
  return COP.format(Math.round(amount)).replace(/\u00a0/g, " ");
}

/** Payment gateways in Colombia take amounts in cents. */
export function toCents(amount: number): number {
  return Math.round(amount) * 100;
}
