import { NextResponse } from "next/server";
import { getOrderByReference } from "@/lib/orders";

export const runtime = "nodejs";

type Params = { params: Promise<{ reference: string }> };

/**
 * Read-only order status, polled from /checkout/confirmacion. Only exposes
 * what's safe to show back through a guessable reference in the URL — the
 * line items/totals aren't sensitive (the customer already saw them at
 * checkout), but the customer's name/address/phone and the label PDF stay
 * server-side only.
 */
export async function GET(_request: Request, { params }: Params) {
  const { reference } = await params;
  const order = await getOrderByReference(reference);

  if (!order) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const { shippingQuote } = order;
  const shippingLabel =
    shippingQuote.source === "envia"
      ? (shippingQuote.carrierDescription ?? shippingQuote.carrier)
      : shippingQuote.zoneLabel;

  return NextResponse.json({
    status: order.status,
    carrier: order.carrier,
    trackingNumber: order.trackingNumber,
    trackUrl: order.trackUrl,
    eta: shippingQuote.eta,
    lines: order.lines,
    subtotal: order.subtotal,
    shippingCost: order.shippingCost,
    shippingLabel,
    total: order.total,
  });
}
