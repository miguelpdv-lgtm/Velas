import { NextResponse } from "next/server";
import { verifyEventSignature } from "@/lib/payments";
import { getOrderByReference, markOrderDeclined, markOrderPaid } from "@/lib/orders";
import { notifyNewOrder } from "@/lib/notify";
import { hashEmail, hashPhone, sendTikTokEvents } from "@/lib/tiktok-server";
import { track } from "@vercel/analytics/server";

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
 * updates the order's payment status and, on approval, emails the admin
 * the full order (lib/notify.ts). Bold may retry delivery (up to 5
 * times over 24h), so both handlers are idempotent (already-resolved orders
 * are a no-op).
 *
 * Bold firma las transacciones de prueba con clave vacía, no con
 * `BOLD_SECRET_KEY`. Aceptar esa firma en producción sería un agujero: quien
 * conozca la URL del webhook podría fabricar un evento firmándolo con clave
 * vacía y dar un pedido por pagado sin haber pagado. Por eso el respaldo de
 * clave vacía está apagado salvo que se pida explícitamente con
 * BOLD_ALLOW_TEST_SIGNATURES=true, que nunca debe activarse en producción.
 */
export async function POST(request: Request) {
  const secret = process.env.BOLD_SECRET_KEY ?? "";
  const signature = request.headers.get("x-bold-signature") ?? "";
  const rawBody = await request.text();

  if (!secret) {
    console.error("[luminni] BOLD_SECRET_KEY sin definir: no se puede verificar el webhook");
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }

  const allowTest = process.env.BOLD_ALLOW_TEST_SIGNATURES === "true";
  const verified =
    verifyEventSignature(rawBody, signature, secret) ||
    (allowTest && verifyEventSignature(rawBody, signature, ""));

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
    console.info("[luminni] payment event", event.type, reference);
  }

  return NextResponse.json({ ok: true });
}

async function handleApproved(reference: string, paymentId: string) {
  const order = await getOrderByReference(reference);
  if (!order) {
    console.error("[luminni] payment approved, no order row for reference", reference);
    return;
  }
  if (order.status !== "pending") {
    return; // already resolved one way or another — Bold redelivered the event
  }

  await markOrderPaid(reference, paymentId);
  console.info("[luminni] payment approved", reference, paymentId);

  // La compra se cuenta aquí y no en el navegador: solo el webhook sabe
  // que el pago se aprobó, y solo una vez por pedido.
  await track("Compra", {
    total: order.total,
    unidades: order.lines.reduce((n, l) => n + l.qty, 0),
  }).catch((err) => console.error("[luminni] analítica de compra falló", err));

  // La compra en TikTok sale de aquí, el único lugar que sabe que el pago
  // se aprobó: llega aunque la persona no vuelva a la confirmación. El
  // event_id es el mismo del Purchase del navegador, así que no se duplica.
  await sendTikTokEvents([
    {
      event: "Purchase",
      event_id: `paid-${reference}`,
      url: order.tracking?.url,
      value: order.total,
      contents: order.lines.map((l) => ({
        content_id: l.slug,
        content_type: "product",
        content_name: l.name,
        quantity: l.qty,
        price: l.unit,
      })),
      user: {
        ip: order.tracking?.ip,
        user_agent: order.tracking?.user_agent,
        ttp: order.tracking?.ttp,
        ttclid: order.tracking?.ttclid,
        external_id: order.tracking?.external_id,
        email: hashEmail(order.customer.email),
        phone: hashPhone(order.customer.phone),
      },
    },
  ]);

  // Solo llega aquí la primera vez: las reentregas de Bold salen arriba,
  // así que el aviso no se duplica. Un fallo del correo no tumba el webhook.
  try {
    await notifyNewOrder(order, paymentId);
  } catch (err) {
    console.error("[luminni] aviso de pedido falló", reference, err);
  }
}

async function handleRejected(reference: string, paymentId: string) {
  const order = await getOrderByReference(reference);
  if (!order) {
    console.error("[luminni] payment rejected, no order row for reference", reference);
    return;
  }
  if (order.status !== "pending") {
    return; // already resolved one way or another — Bold redelivered the event
  }

  await markOrderDeclined(reference, paymentId);
  console.info("[luminni] payment declined", reference, paymentId);
}
