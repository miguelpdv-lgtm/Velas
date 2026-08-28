import { NextResponse } from "next/server";
import { verifyEventSignature } from "@/lib/payments";
import { getOrderByReference, markOrderDeclined, markOrderPaid } from "@/lib/orders";

export const runtime = "nodejs";

type BoldEvent = {
  id: string;
  type: string;
  data?: {
    payment_id?: string;
    metadata?: { reference?: string };
  };
};

/**
 * Bold payment events.
 *
 * Point the Bold dashboard at /api/bold/webhook. The signature covers the
 * exact raw body bytes (base64-encoded, then HMAC-SHA256'd), so this reads
 * `request.text()` first — parsing to JSON and re-serializing would produce
 * a different signature. This is the only place an order should ever be
 * marked as paid or declined.
 *
 * There's no shipping/fulfilment automation wired up here — this just
 * updates the order's payment status. Bold may retry delivery (up to 5
 * times over 24h), so both handlers are idempotent (already-resolved orders
 * are a no-op).
 *
 * Test-mode transactions (made with test keys) are signed by Bold with an
 * empty-string key, not `BOLD_SECRET_KEY` — so this tries the real secret
 * first, then "" as a fallback, rather than trying to detect test vs live
 * from the payload. TODO before go-live: confirm whether a live BOLD_SECRET_KEY
 * makes the "" fallback pointless-but-harmless, or whether it should be
 * dropped so a forged empty-key signature can't slip through in production.
 */
export async function POST(request: Request) {
  const secret = process.env.BOLD_SECRET_KEY ?? "";
  const signature = request.headers.get("x-bold-signature") ?? "";
  const rawBody = await request.text();

  const verified =
    verifyEventSignature(rawBody, signature, secret) ||
    verifyEventSignature(rawBody, signature, "");

  if (!verified) {
    return NextResponse.json({ error: "bad_signature" }, { status: 401 });
  }

  let event: BoldEvent;
  try {
    event = JSON.parse(rawBody) as BoldEvent;
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const reference = event.data?.metadata?.reference;
  const paymentId = event.data?.payment_id;

  if (event.type === "SALE_APPROVED" && reference && paymentId) {
    await handleApproved(reference, paymentId);
  } else if (event.type === "SALE_REJECTED" && reference && paymentId) {
    await handleRejected(reference, paymentId);
  } else {
    console.info("[mp-candles] payment event", event.type, reference);
  }

  return NextResponse.json({ ok: true });
}

async function handleApproved(reference: string, paymentId: string) {
  const order = await getOrderByReference(reference);
  if (!order) {
    console.error("[mp-candles] payment approved, no order row for reference", reference);
    return;
  }
  if (order.status !== "pending") {
    return; // already resolved one way or another — Bold redelivered the event
  }

  await markOrderPaid(reference, paymentId);
  console.info("[mp-candles] payment approved", reference, paymentId);
}

async function handleRejected(reference: string, paymentId: string) {
  const order = await getOrderByReference(reference);
  if (!order) {
    console.error("[mp-candles] payment rejected, no order row for reference", reference);
    return;
  }
  if (order.status !== "pending") {
    return; // already resolved one way or another — Bold redelivered the event
  }

  await markOrderDeclined(reference, paymentId);
  console.info("[mp-candles] payment declined", reference, paymentId);
}
