import "server-only";
import { FREE_SHIPPING_THRESHOLD, quoteShipping, type Department } from "./shipping";
import { isEnviaConfigured, quoteRates, type EnviaAddress } from "./envia";
import type { ShippingQuoteSource } from "./orders";

export type ShippingResolution = {
  cost: number;
  label: string;
  eta: string;
  free: boolean;
  quote: ShippingQuoteSource;
};

/**
 * Tries a real Envia.com quote first (cheapest carrier wins), falls back to
 * the static zone rate in `shipping.ts` if Envia isn't configured or none of
 * its carriers can quote this address. Shared by the real checkout (which
 * also persists the order) and the live quote preview in the checkout form
 * (which doesn't) — both need the exact same resolution so what the
 * customer sees matches what they're charged.
 */
export async function resolveShipping(
  department: Department,
  destination: EnviaAddress,
  totalQty: number,
  subtotal: number,
): Promise<ShippingResolution> {
  // "Envío gratis sobre $180.000" applies no matter which quote source
  // would otherwise price it — a real Envia rate doesn't know about this
  // promise on its own.
  const free = subtotal >= FREE_SHIPPING_THRESHOLD;

  const rates = isEnviaConfigured()
    ? await quoteRates(destination, totalQty, subtotal)
    : null;
  const cheapest = rates
    ? rates.reduce((a, b) => (b.totalPrice < a.totalPrice ? b : a))
    : null;

  if (cheapest) {
    const eta = cheapest.deliveryEstimate ?? "";
    return {
      cost: free ? 0 : Math.round(cheapest.totalPrice),
      label: cheapest.carrierDescription ?? cheapest.carrier,
      eta,
      free,
      quote: {
        source: "envia",
        carrier: cheapest.carrier,
        carrierDescription: cheapest.carrierDescription,
        service: cheapest.service,
        eta,
        currency: cheapest.currency,
      },
    };
  }

  const staticQuote = quoteShipping(department.code, subtotal);
  if (!staticQuote) {
    // department comes from getDepartment(), so its own code always resolves.
    throw new Error(`invalid department code: ${department.code}`);
  }

  return {
    cost: staticQuote.cost,
    label: staticQuote.zone.label,
    eta: staticQuote.zone.eta,
    free: staticQuote.free,
    quote: {
      source: "static",
      zoneLabel: staticQuote.zone.label,
      eta: staticQuote.zone.eta,
    },
  };
}
