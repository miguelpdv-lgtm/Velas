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
 *   CompletePayment   el pago quedó confirmado (confirmación)
 *   Subscribe         correo inscrito en el boletín
 *
 * Todo en COP y con `content_id` = slug de la vela, el mismo id en todos
 * los eventos para que TikTok pueda unir el recorrido. El pago lleva como
 * `event_id` la referencia del pedido: si la confirmación se recarga, el
 * evento no se cuenta dos veces.
 *
 * El correo y el teléfono nunca salen en claro: se normalizan y se cifran
 * con SHA-256 en el navegador antes de dárselos a `ttq.identify`.
 *
 * Si el píxel no cargó (bloqueador, red), cada llamada es un no-op.
 */

export const TIKTOK_PIXEL_ID =
  process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID ?? "DB9QRBBC77U9NS8CM810";

/**
 * El evento de compra. TikTok lo llama "CompletePayment"; si en Events
 * Manager aparece como "Purchase", basta con cambiarlo aquí.
 */
const PURCHASE_EVENT = "CompletePayment";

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

function ttq(): Ttq | null {
  if (typeof window === "undefined") return null;
  return ((window as unknown as { ttq?: Ttq }).ttq ?? null);
}

export function trackPage() {
  ttq()?.page();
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
  ttq()?.track("ViewContent", payload([{ ...line, qty: 1 }]));
}

export function trackAddToCart(line: TrackLine) {
  ttq()?.track("AddToCart", payload([line]));
}

export function trackInitiateCheckout(lines: TrackLine[], value: number) {
  ttq()?.track("InitiateCheckout", payload(lines, value));
}

export function trackAddPaymentInfo(lines: TrackLine[], value: number) {
  ttq()?.track("AddPaymentInfo", payload(lines, value));
}

export function trackPlaceAnOrder(lines: TrackLine[], value: number, reference: string) {
  ttq()?.track("PlaceAnOrder", payload(lines, value), { event_id: `order-${reference}` });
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
  restoreIdentity();
  ttq()?.track(PURCHASE_EVENT, payload(lines, value), { event_id: `paid-${reference}` });
}

export function trackSubscribe() {
  ttq()?.track("Subscribe");
}

/* ------------------------------------------------------------------ */
/* Identidad del comprador (cifrada)                                   */
/* ------------------------------------------------------------------ */

const IDENTITY_KEY = "luminni.tt.identity";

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
    ttq()?.identify(data);
    sessionStorage.setItem(IDENTITY_KEY, JSON.stringify(data));
  } catch {
    /* sin crypto o sin almacenamiento: los eventos salen sin identidad */
  }
}

function restoreIdentity() {
  try {
    const raw = sessionStorage.getItem(IDENTITY_KEY);
    if (raw) ttq()?.identify(JSON.parse(raw));
  } catch {
    /* nada que restaurar */
  }
}
