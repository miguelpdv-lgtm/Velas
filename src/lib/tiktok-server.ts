import "server-only";
import { createHash } from "node:crypto";
import { TIKTOK_PIXEL_ID } from "./tiktok";

/**
 * TikTok Events API — los eventos del píxel, enviados desde el servidor.
 *
 * El navegador puede perder eventos (bloqueadores, iOS, alguien que paga en
 * Bold y no vuelve a la confirmación); el servidor no. Cada evento sale con
 * el mismo `event_id` que su gemelo del navegador, así que TikTok los cuenta
 * una sola vez.
 *
 *   Purchase          webhook de Bold, al aprobarse el pago
 *   PlaceAnOrder      /api/checkout, al crearse el pedido
 *   ViewContent, AddToCart, InitiateCheckout, AddPaymentInfo
 *                     /api/tiktok/event, que reenvía los del navegador
 *
 * Required env:
 *   TIKTOK_ACCESS_TOKEN      token de la Events API (Events Manager → píxel
 *                            "Ventas" → Configuración → Generar token)
 *   TIKTOK_TEST_EVENT_CODE   opcional: manda los eventos a "Test Events"
 *
 * Sin token no se envía nada: el píxel del navegador sigue funcionando solo.
 */

const ENDPOINT = "https://business-api.tiktok.com/open_api/v1.3/event/track/";

export type TikTokUser = {
  /** Ya cifrados con SHA-256. */
  email?: string;
  phone?: string;
  external_id?: string;
  ip?: string;
  user_agent?: string;
  ttp?: string;
  ttclid?: string;
};

export type TikTokContent = {
  content_id: string;
  content_type: "product";
  content_name: string;
  quantity: number;
  price: number;
};

export type TikTokServerEvent = {
  event: string;
  event_id: string;
  /** Segundos Unix. Por defecto, ahora. */
  event_time?: number;
  url?: string;
  referrer?: string;
  user: TikTokUser;
  contents?: TikTokContent[];
  value?: number;
};

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Mismo criterio que el navegador: minúsculas, sin espacios. */
export function hashEmail(email: string): string | undefined {
  const v = email.trim().toLowerCase();
  return v ? sha256(v) : undefined;
}

/** Mismo criterio que el navegador: E.164, +57 para celulares de 10 dígitos. */
export function hashPhone(phone: string): string | undefined {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return undefined;
  return sha256(digits.length === 10 ? `+57${digits}` : `+${digits}`);
}

function cookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  const match = header.split(/;\s*/).find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined;
}

/** IP, navegador y cookies de TikTok (`_ttp`, `ttclid`) de la petición. */
export function userFromRequest(request: Request): TikTokUser {
  const h = request.headers;
  const cookies = h.get("cookie");
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || undefined,
    user_agent: h.get("user-agent") ?? undefined,
    ttp: cookie(cookies, "_ttp"),
    ttclid: cookie(cookies, "ttclid"),
  };
}

function clean<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== "")) as Partial<T>;
}

export type SendResult = { sent: boolean; status?: number; code?: number; message?: string };

export async function sendTikTokEvents(events: TikTokServerEvent[]): Promise<SendResult> {
  const token = process.env.TIKTOK_ACCESS_TOKEN;
  if (!token) return { sent: false, message: "TIKTOK_ACCESS_TOKEN sin definir" };
  if (events.length === 0) return { sent: false, message: "sin eventos" };

  const body = {
    event_source: "web",
    event_source_id: TIKTOK_PIXEL_ID,
    ...(process.env.TIKTOK_TEST_EVENT_CODE ? { test_event_code: process.env.TIKTOK_TEST_EVENT_CODE } : null),
    data: events.map((e) => ({
      event: e.event,
      event_id: e.event_id,
      event_time: e.event_time ?? Math.floor(Date.now() / 1000),
      user: clean(e.user),
      page: clean({ url: e.url, referrer: e.referrer }),
      properties: clean({
        contents: e.contents,
        content_type: e.contents?.length ? "product" : undefined,
        value: e.value,
        currency: e.value !== undefined ? "COP" : undefined,
      }),
    })),
  };

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Access-Token": token },
      body: JSON.stringify(body),
    });
    const json = (await res.json().catch(() => null)) as { code?: number; message?: string } | null;
    if (!res.ok || (json && json.code !== 0)) {
      console.error("[luminni] TikTok Events API rechazó", events.map((e) => e.event), res.status, json?.message);
    }
    return { sent: true, status: res.status, code: json?.code, message: json?.message };
  } catch (err) {
    console.error("[luminni] TikTok Events API no respondió", err);
    return { sent: false, message: "TikTok no respondió" };
  }
}
