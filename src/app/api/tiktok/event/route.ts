import { NextResponse, after } from "next/server";
import { sendTikTokEvents, userFromRequest, type TikTokContent } from "@/lib/tiktok-server";

export const runtime = "nodejs";

/**
 * Reenvío de los eventos del navegador a la Events API de TikTok.
 *
 * El navegador manda el mismo evento que le dio al píxel (con su
 * `event_id`) y aquí se le suma lo que solo el servidor ve bien: la IP, el
 * navegador y las cookies `_ttp`/`ttclid`. TikTok une los dos por el
 * `event_id` y cuenta uno.
 *
 * Solo los eventos de navegación. PlaceAnOrder y Purchase los manda el
 * servidor por su cuenta (/api/checkout y el webhook de Bold), con los
 * datos del pedido; este endpoint no los acepta para que nadie pueda
 * fabricar compras desde fuera.
 */
const ALLOWED = new Set(["ViewContent", "AddToCart", "InitiateCheckout", "AddPaymentInfo"]);

type Incoming = {
  event?: string;
  event_id?: string;
  url?: string;
  referrer?: string;
  contents?: TikTokContent[];
  value?: number;
  /** Ya cifrados en el navegador. */
  user?: { email?: string; phone_number?: string; external_id?: string };
};

const HEX64 = /^[a-f0-9]{64}$/;
const hashed = (v: unknown) => (typeof v === "string" && HEX64.test(v) ? v : undefined);

export async function POST(request: Request) {
  let body: Incoming;
  try {
    body = (await request.json()) as Incoming;
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (!body.event || !ALLOWED.has(body.event) || !body.event_id || body.event_id.length > 100) {
    return NextResponse.json({ error: "invalid_event" }, { status: 400 });
  }

  const contents = Array.isArray(body.contents)
    ? body.contents.slice(0, 20).map((c) => ({
        content_id: String(c.content_id ?? "").slice(0, 80),
        content_type: "product" as const,
        content_name: String(c.content_name ?? "").slice(0, 120),
        quantity: Math.max(1, Math.min(99, Number(c.quantity) || 1)),
        price: Math.max(0, Number(c.price) || 0),
      }))
    : undefined;

  const event = {
    event: body.event,
    event_id: body.event_id,
    url: typeof body.url === "string" ? body.url.slice(0, 500) : undefined,
    referrer: typeof body.referrer === "string" ? body.referrer.slice(0, 500) : undefined,
    contents,
    value: typeof body.value === "number" && body.value >= 0 ? body.value : undefined,
    user: {
      ...userFromRequest(request),
      email: hashed(body.user?.email),
      phone: hashed(body.user?.phone_number),
      external_id: hashed(body.user?.external_id),
    },
  };

  // Diagnóstico: con ?debug=1 se espera a TikTok y se devuelve su respuesta
  // (código y mensaje, nada del token), para comprobar la conexión.
  if (new URL(request.url).searchParams.get("debug") === "1") {
    const result = await sendTikTokEvents([event]);
    return NextResponse.json({ ok: true, tiktok: result });
  }

  // Se responde de una; el envío a TikTok sigue después de la respuesta.
  after(() => sendTikTokEvents([event]));
  return NextResponse.json({ ok: true });
}
