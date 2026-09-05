import { NextResponse } from "next/server";
import { saveSubscriber } from "@/lib/subscribers";

export const runtime = "nodejs";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FUENTES = new Set(["newsletter", "proximamente"]);

/**
 * Newsletter capture.
 *
 * El correo se guarda siempre en Supabase (ver src/lib/subscribers.ts), que
 * es la fuente de verdad. Si además hay NEWSLETTER_WEBHOOK_URL configurado
 * -Mailerlite, Klaviyo, un Zap- se reenvía también ahí; es opcional y su
 * fallo no rompe la suscripción, porque la base de datos ya la tiene.
 *
 * `source` distingue de dónde vino el correo: "proximamente" es quien se
 * suscribió en el muro de próximamente por el 15% de lanzamiento;
 * "newsletter" es el formulario general del sitio ya abierto. Sirve para
 * filtrar a quién enviarle esa campaña más adelante — enviar el código de
 * descuento en sí no está automatizado todavía, no hay envío de correo
 * transaccional montado en este proyecto.
 */
export async function POST(request: Request) {
  let email = "";
  let source = "newsletter";
  try {
    const body = (await request.json()) as { email?: string; source?: string };
    email = String(body?.email ?? "").trim().toLowerCase();
    if (typeof body?.source === "string" && FUENTES.has(body.source)) {
      source = body.source;
    }
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (!EMAIL.test(email) || email.length > 254) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }

  await saveSubscriber(email, source);

  const endpoint = process.env.NEWSLETTER_WEBHOOK_URL;
  if (endpoint) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "luminni.store" }),
      });
      if (!res.ok) {
        console.error("[luminni] newsletter webhook respondió", res.status);
      }
    } catch (e) {
      console.error("[luminni] newsletter webhook inalcanzable", e);
    }
  } else {
    console.info("[luminni] newsletter signup (sin webhook configurado):", email, source);
  }

  return NextResponse.json({ ok: true });
}
