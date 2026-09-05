import { NextResponse, type NextRequest } from "next/server";

/**
 * Muro de «próximamente».
 *
 * Mientras COMING_SOON esté activo, todo el sitio queda detrás de una clave.
 * Quien no la haya introducido ve /proximamente; quien sí, navega normal.
 *
 * Se comprueba una cookie firmada por el servidor en /api/acceso, no la clave
 * en sí: así la clave nunca viaja en cada petición ni queda en el navegador.
 *
 * Deliberadamente NO se bloquea:
 *   /api/bold/webhook   Bold tiene que poder avisar de un pago aunque el
 *                       sitio esté cerrado al público.
 *   /api/subscribe      la puerta lleva su propio formulario de correo
 *                       (15% al lanzar); tiene que poder llegar a la API
 *                       aunque el resto del sitio esté cerrado.
 *   /proximamente       la propia puerta.
 *   /api/acceso         donde se entrega la clave.
 *   los estáticos       si no, la puerta se ve sin tipografía ni imágenes.
 */

const COOKIE = "luminni_acceso";

const LIBRE = [
  "/proximamente",
  "/api/acceso",
  "/api/bold/webhook",
  "/api/subscribe",
];

export function middleware(request: NextRequest) {
  if (process.env.COMING_SOON !== "true") {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

  if (LIBRE.some((ruta) => pathname === ruta || pathname.startsWith(ruta + "/"))) {
    return NextResponse.next();
  }

  if (request.cookies.get(COOKIE)?.value === process.env.ACCESS_TOKEN) {
    return NextResponse.next();
  }

  // Reescritura, no redirección: la URL que pidió el visitante se conserva,
  // así al entrar la clave aterriza donde quería ir.
  //
  // La cabecera avisa al layout de que esto es la puerta, para que no monte
  // el nav ni el pie: no tiene sentido ofrecer navegación a quien no ha
  // entrado, y de paso no se filtra la estructura del sitio.
  const url = request.nextUrl.clone();
  url.pathname = "/proximamente";
  const headers = new Headers(request.headers);
  headers.set("x-luminni-gate", "1");
  return NextResponse.rewrite(url, { request: { headers } });
}

export const config = {
  matcher: [
    // Todo menos los estáticos de Next, el favicon y los archivos con extensión.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.[\\w]+$).*)",
  ],
};
