import { NextResponse } from "next/server";
import { verifyEventSignature } from "@/lib/payments";
import {
  createShipment,
  isEnviaConfigured,
  isShipmentCreationEnabled,
} from "@/lib/envia";
import {
  getOrderByReference,
  markOrderDeclined,
  markOrderPaid,
  markOrderShipmentError,
  markOrderShipped,
} from "@/lib/orders";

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
 * marked as paid.
 *
 * On SALE_APPROVED, this also books the shipment with the carrier/service
 * already quoted at checkout time, using the address persisted in `orders`
 * — a webhook has no access to the browser's checkout form, so the address
 * has to have been saved earlier for this to work at all. Bold may retry
 * delivery (up to 5 times over 24h), so this is idempotent (already
 * paid/shipped orders are a no-op), and a shipment failure never changes
 * the HTTP response — a carrier outage shouldn't trigger a retry storm.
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

async function handleApproved(reference: string, paymentId: string) {
  const order = await getOrderByReference(reference);
  if (!order) {
    console.error("[mp-candles] payment approved, no order row for reference", reference);
    return;
  }
  if (order.status === "paid" || order.status === "shipped") {
    return; // already handled — Bold redelivered the event
  }

  await markOrderPaid(reference, paymentId);
  console.info("[mp-candles] payment approved", reference, paymentId);

  if (!isEnviaConfigured() || order.shippingQuote.source !== "envia") {
    await markOrderShipmentError(reference, "no_carrier_quote_at_checkout");
    console.error("[mp-candles] no Envia quote to ship from — needs a manual label", reference);
    return;
  }

  if (!isShipmentCreationEnabled()) {
    // Envia has no sandbox for this account — createShipment is real money
    // and a real label. Paused until ENVIA_ENABLE_SHIPPING_LABELS=true, so
    // a Bold test-key payment can't trigger a real shipment.
    console.info("[mp-candles] shipment creation paused (ENVIA_ENABLE_SHIPPING_LABELS unset)", reference);
    return;
  }

  const totalQty = order.lines.reduce((sum, line) => sum + line.qty, 0);
  const shipment = await createShipment(
    {
      name: `${order.customer.firstName} ${order.customer.lastName}`.trim(),
      phone: order.customer.phone,
      street: order.shippingAddress.address,
      city: order.shippingAddress.city,
      state: order.shippingAddress.department,
      country: "CO",
      postalCode: order.shippingAddress.postalCode,
    },
    order.shippingQuote.carrier,
    order.shippingQuote.service,
    totalQty,
    order.subtotal,
    reference,
  );

  if (!shipment) {
    await markOrderShipmentError(reference, "envia_generate_failed");
    console.error("[mp-candles] shipment creation failed — needs manual follow-up", reference);
    return;
  }

  await markOrderShipped(reference, {
    carrier: shipment.carrier,
    trackingNumber: shipment.trackingNumber,
    trackUrl: shipment.trackUrl,
    labelUrl: shipment.labelUrl,
  });
  console.info("[mp-candles] shipment created", reference, shipment.trackingNumber);
}
