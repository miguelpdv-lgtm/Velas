import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Payment gateway — Bold.
 *
 * Bold's "Botón de pagos" is launched client-side (a small script the
 * browser loads, then `new BoldCheckout({...}).open()`) rather than a plain
 * GET redirect like some gateways — this module only builds the signed
 * session data; `CheckoutForm.tsx` is what actually opens the checkout.
 *
 * We never see card data: Bold hosts the payment form. The integrity
 * signature makes the amount tamper proof (recomputed server-side, the
 * browser only carries it).
 *
 * Required env (see .env.example):
 *   NEXT_PUBLIC_BOLD_API_KEY  identity key, test or live
 *   BOLD_SECRET_KEY           used to sign the transaction + verify webhooks
 *   NEXT_PUBLIC_SITE_URL      absolute origin, for the redirect back
 */

export const CURRENCY = "COP";

export type CheckoutSession = {
  apiKey: string;
  orderId: string;
  amount: number;
  currency: string;
  integritySignature: string;
  redirectionUrl: string;
  /** True when the gateway is not configured yet — UI shows a notice. */
  sandbox: boolean;
};

/** LUM-<epoch36>-<random>. Unique per attempt, Bold rejects duplicates. */
export function newReference(): string {
  return `LUM-${Date.now().toString(36).toUpperCase()}-${randomBytes(4)
    .toString("hex")
    .toUpperCase()}`;
}

/**
 * Bold integrity signature:
 * SHA256(orderId + amount + currency + secretKey)
 * Amount is the whole COP value — Bold doesn't use cents like some gateways.
 */
export function signTransaction(
  orderId: string,
  amount: number,
  currency: string,
  secret: string,
): string {
  return createHash("sha256")
    .update(`${orderId}${amount}${currency}${secret}`)
    .digest("hex");
}

export function buildCheckoutSession(
  total: number,
  reference: string,
): CheckoutSession {
  const apiKey = process.env.NEXT_PUBLIC_BOLD_API_KEY ?? "";
  const secret = process.env.BOLD_SECRET_KEY ?? "";
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const amount = Math.round(total);
  // Bold doesn't echo our reference back on redirect, so it has to already
  // be in this URL.
  const redirectionUrl = `${origin}/checkout/confirmacion?ref=${encodeURIComponent(reference)}`;

  return {
    apiKey,
    orderId: reference,
    amount,
    currency: CURRENCY,
    integritySignature: signTransaction(reference, amount, CURRENCY, secret),
    redirectionUrl,
    sandbox: !apiKey || !secret,
  };
}

/**
 * Webhook event signature check.
 * Bold sends `x-bold-signature`: HMAC-SHA256(base64(rawBody), secretKey),
 * hex-encoded. Needs the exact raw body text — re-serializing parsed JSON
 * would produce a different signature.
 *
 * An empty `secret` is a legitimate input here, not a misconfiguration: Bold
 * signs test-mode transactions (made with test keys) with an empty-string
 * key regardless of your real `BOLD_SECRET_KEY` — confirmed on their
 * webhook docs ("la firma usa una clave vacía ... cuando se quiere
 * verificar una transacción que se realizó con las llaves de pruebas").
 * La ruta del webhook prueba primero la clave real. El respaldo con clave
 * vacía solo se usa si BOLD_ALLOW_TEST_SIGNATURES=true, porque aceptarlo
 * siempre permitiría forjar un evento de pago en producción.
 */
export function verifyEventSignature(
  rawBody: string,
  signature: string,
  secret: string,
): boolean {
  if (!signature) return false;

  const encoded = Buffer.from(rawBody, "utf8").toString("base64");
  const hmac = createHmac("sha256", secret).update(encoded).digest("hex");

  const a = Buffer.from(hmac, "hex");
  const b = Buffer.from(signature, "hex");
  if (a.length !== b.length) return false;

  return timingSafeEqual(a, b);
}
