import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { toCents } from "./money";

/**
 * Payment gateway — Wompi (Bancolombia).
 *
 * Chosen over Stripe because Stripe does not process domestic Colombian
 * payments; Wompi covers cards, PSE, Nequi, Bancolombia transfer and cash at
 * Corresponsal. PayU and Mercado Pago are the drop-in alternatives — both use
 * the same "build a signed redirect and let the gateway host the form" shape,
 * so only this file changes.
 *
 * We never see card data: the customer is redirected to Wompi's hosted
 * checkout with a signed payload. The signature makes the amount tamper proof.
 *
 * Required env (see .env.example):
 *   NEXT_PUBLIC_WOMPI_PUBLIC_KEY  pub_prod_xxx / pub_test_xxx
 *   WOMPI_INTEGRITY_SECRET        used to sign the transaction
 *   WOMPI_EVENTS_SECRET           used to verify webhook events
 *   NEXT_PUBLIC_SITE_URL          absolute origin, for the redirect back
 */

export const WOMPI_CHECKOUT_URL = "https://checkout.wompi.co/p/";
export const CURRENCY = "COP";

export type CheckoutSession = {
  checkoutUrl: string;
  publicKey: string;
  reference: string;
  amountInCents: number;
  currency: string;
  signature: string;
  redirectUrl: string;
  /** True when the gateway is not configured yet — UI shows a notice. */
  sandbox: boolean;
};

/** MIP-<epoch36>-<random>. Unique per attempt, Wompi rejects duplicates. */
export function newReference(): string {
  return `MIP-${Date.now().toString(36).toUpperCase()}-${randomBytes(4)
    .toString("hex")
    .toUpperCase()}`;
}

/**
 * Wompi integrity signature:
 * SHA256(reference + amountInCents + currency + integritySecret)
 */
export function signTransaction(
  reference: string,
  amountInCents: number,
  currency: string,
  secret: string,
): string {
  return createHash("sha256")
    .update(`${reference}${amountInCents}${currency}${secret}`)
    .digest("hex");
}

export function buildCheckoutSession(total: number): CheckoutSession {
  const publicKey = process.env.NEXT_PUBLIC_WOMPI_PUBLIC_KEY ?? "";
  const secret = process.env.WOMPI_INTEGRITY_SECRET ?? "";
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const reference = newReference();
  const amountInCents = toCents(total);
  const redirectUrl = `${origin}/checkout/confirmation`;

  return {
    checkoutUrl: WOMPI_CHECKOUT_URL,
    publicKey,
    reference,
    amountInCents,
    currency: CURRENCY,
    signature: signTransaction(reference, amountInCents, CURRENCY, secret),
    redirectUrl,
    sandbox: !publicKey || !secret,
  };
}

/**
 * Webhook event signature check.
 * Wompi sends `signature.properties` (dot paths into the event data),
 * `signature.checksum` and `timestamp`.
 */
export function verifyEventSignature(event: unknown, secret: string): boolean {
  if (!secret) return false;
  const e = event as {
    data?: Record<string, unknown>;
    timestamp?: number;
    signature?: { properties?: string[]; checksum?: string };
  };
  const properties = e?.signature?.properties;
  const checksum = e?.signature?.checksum;
  if (!properties || !checksum || !e.data) return false;

  const concatenated = properties
    .map((path) => String(readPath(e.data, path) ?? ""))
    .join("");

  const computed = createHash("sha256")
    .update(`${concatenated}${e.timestamp ?? ""}${secret}`)
    .digest("hex");

  return computed.toLowerCase() === checksum.toLowerCase();
}

function readPath(source: unknown, path: string): unknown {
  return path
    .split(".")
    .reduce<unknown>(
      (acc, key) =>
        acc && typeof acc === "object"
          ? (acc as Record<string, unknown>)[key]
          : undefined,
      source,
    );
}
