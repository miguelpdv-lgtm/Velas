import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Newsletter persistence — Supabase.
 *
 * Mismo patrón que orders.ts: server-only, la service-role key nunca llega
 * al navegador, y sin las variables de entorno configuradas todo aquí
 * degrada a no-op en vez de lanzar, para que el formulario siga
 * respondiendo "ok" en desarrollo aunque no haya base de datos detrás.
 *
 * Required env (ver .env.example):
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */

let client: SupabaseClient | null | undefined;

function getClient(): SupabaseClient | null {
  if (client !== undefined) return client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.warn("[luminni] Supabase not configured — subscribers won't be persisted.");
    client = null;
    return client;
  }

  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

/**
 * Guarda un correo. Si ya existe, no es un error: alguien que se suscribe
 * dos veces sigue suscrito una vez, sin más.
 *
 * Devuelve null cuando Supabase no está configurado —el llamador decide si
 * eso basta para responder "ok" igualmente, como ya hacía este endpoint
 * antes de tener base de datos.
 */
export async function saveSubscriber(
  email: string,
  source: string,
): Promise<{ ok: true } | null> {
  const supabase = getClient();
  if (!supabase) return null;

  const { error } = await supabase
    .from("subscribers")
    .upsert({ email, source }, { onConflict: "email", ignoreDuplicates: true });

  if (error) {
    console.error("[luminni] saveSubscriber failed", email, error.message);
    return null;
  }

  return { ok: true };
}
