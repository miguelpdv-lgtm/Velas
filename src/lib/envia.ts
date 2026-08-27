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

/**
 * Some Envia accounts don't offer a sandbox — `ENVIA_API_TOKEN` may be a
 * real, billable production token even while Bold is still on test keys.
 * Rate quotes are free either way, but `createShipment` spends real money
 * and prints a real label, so the webhook gates it behind this flag until
 * you're confident a "paid" webhook event means a real payment. Set
 * `ENVIA_ENABLE_SHIPPING_LABELS=true` once Bold is live.
 */
export function isShipmentCreationEnabled(): boolean {
  return process.env.ENVIA_ENABLE_SHIPPING_LABELS === "true";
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

/**
 * Colombian carriers on Envia match addresses by Código DANE, not by city
 * name — `city` and `postalCode` are expected to carry the same DANE code
 * (confirmed against this account: a human city name like "Medellín" 400s
 * with "Codigo DANE ... no encontrado", the postal code in both fields
 * quotes fine). Every `EnviaAddress` goes through this before being sent.
 *
 * Only verified against `/ship/rate/` so far (shipment creation is gated
 * behind `ENVIA_ENABLE_SHIPPING_LABELS`, see `isShipmentCreationEnabled`).
 * Before turning that on, confirm `/ship/generate/` doesn't need the human
 * city name for a legible label — this may need to stop applying there.
 */
function forEnviaApi(address: EnviaAddress): EnviaAddress {
  if (address.country !== "CO") return address;
  return { ...address, city: address.postalCode };
}

/** Wax content only — see `OBJETO` in collections.ts. Jar/vessel is separate. */
const WAX_WEIGHT_G = 147;
/** Empty jar/vessel, per candle. */
const JAR_WEIGHT_G = 150;
/** Flat box/padding allowance, per shipment (not per item). */
const PACKAGING_WEIGHT_KG = 0.1;

function buildPackage(totalQty: number, declaredValue: number) {
  const perCandleKg = (WAX_WEIGHT_G + JAR_WEIGHT_G) / 1000;
  const weightKg = Math.max(0.2, perCandleKg * totalQty + PACKAGING_WEIGHT_KG);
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
 * Colombian carriers this account has been confirmed to work with (via a
 * manual sandbox/production test call — see envia.ts history). Despite the
 * docs describing `/ship/rate/` as a single "compare 100+ carriers" call,
 * this account's plan requires `shipment.carrier` and only quotes one
 * carrier per request — so quoteRates fires one request per carrier and
 * merges whichever succeed. A carrier that 400s for this address (e.g. a
 * DANE city-code mismatch) is skipped rather than failing the whole quote.
 */
const CARRIERS = ["tcc", "servientrega", "coordinadora", "interrapidisimo"];

/**
 * Compares rates across carriers for a destination. Returns `null` (never
 * throws) on any failure — the caller falls back to `quoteShipping()`.
 */
export async function quoteRates(
  destination: EnviaAddress,
  totalQty: number,
  declaredValue: number,
): Promise<RateOption[] | null> {
  const packages = buildPackage(totalQty, declaredValue);
  const origin = forEnviaApi(buildOrigin());
  const dest = forEnviaApi(destination);

  const attempts = await Promise.allSettled(
    CARRIERS.map((carrier) =>
      enviaFetch<{ data?: RateOption[]; error?: unknown }>("/ship/rate/", {
        origin,
        destination: dest,
        packages,
        shipment: { type: 1, carrier },
        settings: { currency: "COP" },
      }),
    ),
  );

  const rates = attempts.flatMap((attempt) => {
    if (attempt.status !== "fulfilled" || !attempt.value?.data?.length) {
      if (attempt.status === "fulfilled" && attempt.value?.error) {
        console.info("[mp-candles] envia carrier quote skipped", JSON.stringify(attempt.value.error));
      }
      return [];
    }
    return attempt.value.data;
  });

  if (rates.length === 0) {
    console.error("[mp-candles] envia quoteRates: no carrier returned a rate");
    return null;
  }

  return rates;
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
    origin: forEnviaApi(buildOrigin()),
    destination: forEnviaApi(destination),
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
