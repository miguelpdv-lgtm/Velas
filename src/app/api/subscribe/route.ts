import { NextResponse } from "next/server";

export const runtime = "nodejs";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Newsletter capture.
 *
 * Deliberately provider agnostic: validate here, then forward to whichever
 * list lives behind NEWSLETTER_WEBHOOK_URL (Mailerlite, Klaviyo, a Google
 * Sheet, a Zap). With no webhook configured the address is accepted and
 * logged so the form still works in development.
 */
export async function POST(request: Request) {
  let email = "";
  try {
    const body = (await request.json()) as { email?: string };
    email = String(body?.email ?? "").trim().toLowerCase();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (!EMAIL.test(email) || email.length > 254) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }

  const endpoint = process.env.NEWSLETTER_WEBHOOK_URL;

  if (endpoint) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
         body: JSON.stringify({ email, source: "mipcandles.com" }),
      });
      if (!res.ok) {
        return NextResponse.json({ error: "provider_error" }, { status: 502 });
      }
    } catch {
      return NextResponse.json({ error: "provider_unreachable" }, { status: 502 });
    }
  } else {
     console.info("[mip-candles] newsletter signup (no provider configured):", email);
  }

  return NextResponse.json({ ok: true });
}
