import "server-only";

/**
 * Shipping carrier — Envia.com.
 *
 * A multi-carrier aggregator (Servientrega, Interrapidísimo, Coordinadora,
 * TCC and others) rather than one single carrier's API: one integration
 * quotes and books across all of them, and MP Candles doesn't have to pick
 * a carrier up front or juggle several accounts.
 *
 * Required env (see .env.example):
 *   ENVIA_API_TOKEN        bearer token from the Envia dashboard
 *   ENVIA_API_BASE_URL     https://api-test.envia.com/ (sandbox) or
 *                          https://api.envia.com/ (production)
 *   SHIP_ORIGIN_*          the workshop/warehouse address, sent as `origin`
 *                          on every rate quote and label
 *
 * Every function here returns `null` instead of throwing when Envia isn't
 * configured or a request fails, so callers can fall back to the static
 * zone-rate quote in `shipping.ts` — the same "sandbox" fallback spirit as
 * `payments.ts` uses for Bold.
 */

const BASE_URL = process.env.ENVIA_API_BASE_URL ?? "https://api-test.envia.com/";

export type EnviaAddress = {
  name: string;
  phone: string;
  street: string;
  number?: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
};

export type RateOption = {
  carrier: string;
  carrierDescription?: string;
  service: string;
  serviceDescription?: string;
  deliveryEstimate?: string;
  totalPrice: number;
  currency: string;
};

export type ShipmentResult = {
  carrier: string;
  service: string;
  trackingNumber: string;
  trackUrl: string;
  labelUrl: string;
  totalPrice: number;
  currency: string;
};

export type TrackEvent = {
  status: string;
  description?: string;
  date?: string;
};

export type TrackInfo = {
  trackingNumber: string;
  status: string;
  history: TrackEvent[];
};

export function isEnviaConfigured(): boolean {
  return !!process.env.ENVIA_API_TOKEN;
}

export function buildOrigin(): EnviaAddress {
  return {
    name: process.env.SHIP_ORIGIN_NAME ?? "MP Candles",
    phone: process.env.SHIP_ORIGIN_PHONE ?? "",
    street: process.env.SHIP_ORIGIN_STREET ?? "",
    number: process.env.SHIP_ORIGIN_NUMBER,
    city: process.env.SHIP_ORIGIN_CITY ?? "",
    state: process.env.SHIP_ORIGIN_STATE ?? "",
    country: process.env.SHIP_ORIGIN_COUNTRY ?? "CO",
    postalCode: process.env.SHIP_ORIGIN_POSTAL_CODE ?? "",
  };
}

/** Every candle is 147 g; a small box adds a fixed packaging allowance. */
function buildPackage(totalQty: number, declaredValue: number) {
  const weightKg = Math.max(0.2, (147 * totalQty) / 1000 + 0.1);
  return [
    {
      type: "box",
      content: "Velas",
      amount: 1,
      declaredValue,
      lengthUnit: "CM",
      weightUnit: "KG",
      weight: Number(weightKg.toFixed(2)),
      dimensions: { length: 15, width: 15, height: 10 },
    },
  ];
}

async function enviaFetch<T>(
  path: string,
  body: Record<string, unknown>,
): Promise<T | null> {
  const token = process.env.ENVIA_API_TOKEN;
  if (!token) return null;

  try {
    const res = await fetch(new URL(path, BASE_URL), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      console.error("[mp-candles] envia request failed", path, res.status);
      return null;
    }

    return (await res.json()) as T;
  } catch (err) {
    console.error("[mp-candles] envia request errored", path, err);
    return null;
  }
}

/**
 * Compares rates across carriers for a destination. Returns `null` (never
 * throws) on any failure — the caller falls back to `quoteShipping()`.
 */
export async function quoteRates(
  destination: EnviaAddress,
  totalQty: number,
  declaredValue: number,
): Promise<RateOption[] | null> {
  const result = await enviaFetch<{ data?: RateOption[] }>("/ship/rate/", {
    origin: buildOrigin(),
    destination,
    packages: buildPackage(totalQty, declaredValue),
    shipment: { type: 1 },
    settings: { currency: "COP" },
  });

  return result?.data && result.data.length > 0 ? result.data : null;
}

/**
 * Books the shipment and generates the label ("guía"). `carrier`/`service`
 * should come from a prior `quoteRates()` call — the price actually charged
 * can differ slightly from the quote, so trust `totalPrice` in the response.
 */
export async function createShipment(
  destination: EnviaAddress,
  carrier: string,
  service: string,
  totalQty: number,
  declaredValue: number,
  reference: string,
): Promise<ShipmentResult | null> {
  const result = await enviaFetch<{
    data?: Array<{
      carrier: string;
      service: string;
      trackingNumber: string;
      trackUrl: string;
      label: string;
      totalPrice: number;
      currency: string;
    }>;
  }>("/ship/generate/", {
    origin: buildOrigin(),
    destination,
    packages: buildPackage(totalQty, declaredValue),
    shipment: { type: 1, carrier, service },
    settings: { printFormat: "PDF", printSize: "STOCK_4X6" },
    reference,
  });

  const shipment = result?.data?.[0];
  if (!shipment) {
    console.error("[mp-candles] envia createShipment: no shipment in response", reference);
    return null;
  }

  return {
    carrier: shipment.carrier,
    service: shipment.service,
    trackingNumber: shipment.trackingNumber,
    trackUrl: shipment.trackUrl,
    labelUrl: shipment.label,
    totalPrice: shipment.totalPrice,
    currency: shipment.currency,
  };
}

export async function trackShipment(
  trackingNumber: string,
): Promise<TrackInfo | null> {
  const result = await enviaFetch<{ data?: TrackInfo[] }>(
    "/ship/generaltrack/",
    { trackingNumbers: [trackingNumber] },
  );
  return result?.data?.[0] ?? null;
}
