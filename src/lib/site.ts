/**
 * El origen público del sitio, para todo lo que tiene que ser una URL
 * absoluta: metadatos, sitemap, robots y datos estructurados.
 *
 * Sale de NEXT_PUBLIC_SITE_URL. Si falta en producción se usa el dominio
 * real, para que Google nunca vea un `localhost` en una canónica.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.NODE_ENV === "production" ? "https://luminni.store" : "http://localhost:3000")
).replace(/\/+$/, "");

/** "/objetos/x" -> "https://luminni.store/objetos/x". Las absolutas pasan tal cual. */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

/**
 * Solo el despliegue de producción se deja indexar. Las vistas previas
 * (Vercel u otro host que marque VERCEL_ENV) piden no aparecer en Google.
 */
export const INDEXABLE =
  !process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production";
