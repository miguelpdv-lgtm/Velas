import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";

/**
 * Puerta del sitio en «próximamente».
 *
 * Recibe la clave, la compara en tiempo constante y, si coincide, deja una
 * cookie httpOnly con el token que el middleware espera. La clave nunca se
 * guarda en el navegador ni viaja más de una vez.
 *
 * Se limita a un intento por segundo y por IP. No es una defensa seria contra
 * un atacante decidido —para eso haría falta un almacén compartido— pero
 * frena el ataque por fuerza bruta desde una sola máquina, que es el riesgo
 * real de una clave corta escrita a mano.
 */

const COOKIE = "luminni_acceso";
const intentos = new Map<string, number>();

function igual(a: string, b: string) {
  // Se comparan digests para que la comparación no filtre la longitud.
  const ha = createHmac("sha256", "luminni").update(a).digest();
  const hb = createHmac("sha256", "luminni").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export async function POST(request: Request) {
  const esperada = process.env.SITE_PASSWORD;
  const token = process.env.ACCESS_TOKEN;

  if (!esperada || !token) {
    console.error("[luminni] falta SITE_PASSWORD o ACCESS_TOKEN");
    return NextResponse.json({ error: "not_configured" }, { status: 500 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "desconocida";
  const ahora = Date.now();
  const ultimo = intentos.get(ip) ?? 0;
  if (ahora - ultimo < 1000) {
    return NextResponse.json({ error: "demasiados_intentos" }, { status: 429 });
  }
  intentos.set(ip, ahora);

  let clave = "";
  try {
    const body = (await request.json()) as { clave?: unknown };
    clave = typeof body.clave === "string" ? body.clave : "";
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  if (!igual(clave, esperada)) {
    return NextResponse.json({ error: "clave_incorrecta" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // un mes
  });
  return response;
}
