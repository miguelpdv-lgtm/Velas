import { NextResponse } from "next/server";
import { verifyEventSignature } from "@/lib/payments";

export const runtime = "nodejs";

/**
 * Wompi transaction events.
 *
 * Point the Wompi dashboard at /api/wompi/webhook. Every event is signature
 * checked before anything is trusted; this is the only place an order should
 * ever be marked as paid.
 */
export async function POST(request: Request) {
  const secret = process.env.WOMPI_EVENTS_SECRET ?? "";

  let event: unknown;
  try {
    event = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (!verifyEventSignature(event, secret)) {
    return NextResponse.json({ error: "bad_signature" }, { status: 401 });
  }

  const { data } = event as {
    data: { transaction?: { id: string; status: string; reference: string } };
  };
  const tx = data?.transaction;

  if (tx?.status === "APPROVED") {
    // TODO: persist the order, send the confirmation email, notify fulfilment.
    console.info("[mip-candles] payment approved", tx.reference, tx.id);
  } else {
    console.info("[mip-candles] payment event", tx?.status, tx?.reference);
  }

  return NextResponse.json({ ok: true });
}
