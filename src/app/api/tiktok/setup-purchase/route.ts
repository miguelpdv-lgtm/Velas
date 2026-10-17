import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { sendTikTokEvents, userFromRequest } from "@/lib/tiktok-server";

export const runtime = "nodejs";

/**
 * TEMPORAL: un único Purchase para activar el evento en TikTok Events
 * Manager mientras llega la primera venta real. Protegido con una clave de
 * un solo uso (aquí solo vive su hash); se borra apenas se use.
 */
const KEY_SHA256 = "94db550cb61169d28bd9984db44530a0cc2870067ce001dbd1119189fb5cf145";

export async function POST(request: Request) {
  const key = new URL(request.url).searchParams.get("key") ?? "";
  if (createHash("sha256").update(key).digest("hex") !== KEY_SHA256) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const result = await sendTikTokEvents([
    {
      event: "Purchase",
      event_id: `setup-purchase-${Date.now()}`,
      url: "https://www.luminni.store/checkout/confirmacion",
      value: 59900,
      contents: [
        { content_id: "pumpkin-king", content_type: "product", content_name: "Pumpkin King", quantity: 1, price: 59900 },
      ],
      user: userFromRequest(request),
    },
  ]);
  return NextResponse.json({ ok: true, tiktok: result });
}
