/**
 * TikTok Pixel — eventos de la tienda.
 *
 * El código base se carga en el layout (components/TikTokPixel.tsx); aquí
 * vive todo lo que se le cuenta a TikTok después:
 *
 *   ViewContent       página de una vela
 *   AddToCart         "Añadir a la colección"
 *   InitiateCheckout  entrar al checkout con la bolsa llena
 *   AddPaymentInfo    datos completos, justo antes de abrir Bold
 *   PlaceAnOrder      el pedido quedó creado (aún sin pagar)
 *   Purchase          el pago quedó confirmado (confirmación)
 *   Subscribe         correo inscrito en el boletín
 *
 * Todo en COP y con `content_id` = slug de la vela, el mismo id en todos
 * los eventos para que TikTok pueda unir el recorrido. El pago lleva como
 * `event_id` la referencia del pedido: si la confirmación se recarga, el
 * evento no se cuenta dos veces.
 *
 * El correo, el teléfono y el `external_id` nunca salen en claro: se
 * normalizan y se cifran con SHA-256 en el navegador antes de dárselos a
 * `ttq.identify`. El `external_id` es un id anónimo de este navegador, el
 * mismo en todas las visitas, para que TikTok una el recorrido completo.
 *
 * Cada evento lleva un `event_id`. Los de navegación (ViewContent,
 * AddToCart, InitiateCheckout, AddPaymentInfo) se reenvían además a
 * /api/tiktok/event, que los manda a la Events API desde el servidor con el
 * mismo id; PlaceAnOrder y Purchase los manda el servidor por su cuenta
 * (ver lib/tiktok-server.ts). TikTok une cada par y cuenta uno.
 *
 * Si el píxel no cargó (bloqueador, red), el reenvío al servidor sale igual.
 */

export const TIKTOK_PIXEL_ID =
  process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID ?? "DB9QRBBC77U9NS8CM810";

/** El evento de compra, con el nombre que usa el píxel "Ventas". */
const PURCHASE_EVENT = "Purchase";

type TtqContent = {
  content_id: string;
  content_type: "product";
  content_name: string;
  quantity: number;
  price: number;
};

type Ttq = {
  page: () => void;
  track: (event: string, props?: Record<string, unknown>, options?: { event_id?: string }) => void;
  identify: (data: Record<string, string>) => void;
};

function rawTtq(): Ttq | null {
  if (typeof window === "undefined") return null;
  return ((window as unknown as { ttq?: Ttq }).ttq ?? null);
}

/** Los que también se reenvían al servidor (ver /api/tiktok/event). */
const RELAYED = new Set(["ViewContent", "AddToCart", "InitiateCheckout", "AddPaymentInfo"]);

function newEventId(event: string): string {
  try {
    return `${event}-${crypto.randomUUID()}`;
  } catch {
    return `${event}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

/** Identidad primero, luego el evento; y su gemelo al servidor si toca. */
function track(event: string, props?: Record<string, unknown>, options?: { event_id?: string }) {
  if (typeof window === "undefined") return;
  const eventId = options?.event_id ?? newEventId(event);
  const t = rawTtq();
  if (t) {
    applyIdentity();
    t.track(event, props, { event_id: eventId });
  }
  if (RELAYED.has(event)) {
    fetch("/api/tiktok/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        event,
        event_id: eventId,
        url: window.location.href,
        referrer: document.referrer || undefined,
        user: storedIdentity(),
        ...props,
      }),
    }).catch(() => {});
  }
}

/**
 * Lo que /api/checkout guarda en el pedido para que el webhook de Bold
 * pueda mandar la compra a TikTok con la misma persona y el mismo anuncio.
 */
export function checkoutTracking(): { external_id?: string; url: string } {
  return { external_id: storedIdentity().external_id, url: window.location.href };
}

/** Quien llega desde un anuncio trae `?ttclid=`: se guarda 30 días. */
export function rememberClickId() {
  try {
    const id = new URLSearchParams(window.location.search).get("ttclid");
    if (id) {
      document.cookie = `ttclid=${encodeURIComponent(id)}; Max-Age=${60 * 60 * 24 * 30}; Path=/; SameSite=Lax; Secure`;
    }
  } catch {
    /* nada */
  }
}

export function trackPage() {
  rawTtq()?.page();
}

export type TrackLine = { slug: string; name: string; qty: number; unit: number };

function payload(lines: TrackLine[], value?: number) {
  const contents: TtqContent[] = lines.map((l) => ({
    content_id: l.slug,
    content_type: "product",
    content_name: l.name,
    quantity: l.qty,
    price: l.unit,
  }));
  return {
    contents,
    value: value ?? lines.reduce((sum, l) => sum + l.unit * l.qty, 0),
    currency: "COP",
  };
}

export function trackViewContent(line: Omit<TrackLine, "qty">) {
  track("ViewContent", payload([{ ...line, qty: 1 }]));
}

export function trackAddToCart(line: TrackLine) {
  track("AddToCart", payload([line]));
}

export function trackInitiateCheckout(lines: TrackLine[], value: number) {
  track("InitiateCheckout", payload(lines, value));
}

export function trackAddPaymentInfo(lines: TrackLine[], value: number) {
  track("AddPaymentInfo", payload(lines, value));
}

export function trackPlaceAnOrder(lines: TrackLine[], value: number, reference: string) {
  track("PlaceAnOrder", payload(lines, value), { event_id: `order-${reference}` });
}

/** Una sola vez por pedido, aunque la confirmación se recargue. */
export function trackPurchase(lines: TrackLine[], value: number, reference: string) {
  const key = `luminni.tt.paid.${reference}`;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
  } catch {
    /* sin almacenamiento: el event_id evita el doble conteo igual */
  }
  track(PURCHASE_EVENT, payload(lines, value), { event_id: `paid-${reference}` });
}

export function trackSubscribe() {
  track("Subscribe");
}

/* ------------------------------------------------------------------ */
/* Identidad del comprador (cifrada)                                   */
/* ------------------------------------------------------------------ */

const IDENTITY_KEY = "luminni.tt.identity";
const VISITOR_KEY = "luminni.tt.visitor";

/**
 * Un id anónimo y estable para este navegador (no es ningún dato personal),
 * guardado ya cifrado: así se puede aplicar sin esperar antes de cada evento.
 * La primera visita lo crea en `identifyVisitor`.
 */
function storedIdentity(): Record<string, string> {
  try {
    const data: Record<string, string> = {};
    const visitor = localStorage.getItem(VISITOR_KEY);
    if (visitor) data.external_id = visitor;
    const buyer = sessionStorage.getItem(IDENTITY_KEY);
    if (buyer) Object.assign(data, JSON.parse(buyer));
    return data;
  } catch {
    return {};
  }
}

/** `ttq.identify` va antes de cada evento, como pide TikTok. */
function applyIdentity() {
  const data = storedIdentity();
  if (Object.keys(data).length) rawTtq()?.identify(data);
}

/** Crea el id cifrado del navegador si todavía no existe. */
export async function identifyVisitor() {
  try {
    if (!localStorage.getItem(VISITOR_KEY)) {
      localStorage.setItem(VISITOR_KEY, await sha256(crypto.randomUUID()));
    }
    applyIdentity();
  } catch {
    /* sin crypto o sin almacenamiento: los eventos salen sin identidad */
  }
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Celulares colombianos de 10 dígitos llegan sin indicativo: +57. */
function e164(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+57${digits}`;
  return `+${digits}`;
}

/**
 * Se identifica al comprador en el checkout y se guarda el dato cifrado en
 * la pestaña: Bold saca a la persona del sitio para pagar, y al volver a la
 * confirmación hay que decírselo otra vez al píxel.
 */
export async function identifyBuyer(email: string, phone: string) {
  try {
    const data: Record<string, string> = {};
    if (email.trim()) data.email = await sha256(email.trim().toLowerCase());
    if (phone.trim()) data.phone_number = await sha256(e164(phone));
    sessionStorage.setItem(IDENTITY_KEY, JSON.stringify(data));
    applyIdentity();
  } catch {
    /* sin crypto o sin almacenamiento: los eventos salen sin identidad */
  }
}
