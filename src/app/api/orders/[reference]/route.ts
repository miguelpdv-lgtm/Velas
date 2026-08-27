import { NextResponse } from "next/server";
import { getOrderByReference } from "@/lib/orders";

export const runtime = "nodejs";

type Params = { params: Promise<{ reference: string }> };

/**
 * Read-only order status, polled from /checkout/confirmacion. Only exposes
 * what's safe to show back through a guessable reference in the URL — never
 * the customer's name/address/phone or the label PDF.
 */
export async function GET(_request: Request, { params }: Params) {
  const { reference } = await params;
  const order = await getOrderByReference(reference);

  if (!order) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const eta = order.shippingQuote.eta;

  return NextResponse.json({
    status: order.status,
    carrier: order.carrier,
    trackingNumber: order.trackingNumber,
    trackUrl: order.trackUrl,
    eta,
  });
}
