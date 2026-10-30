import { track } from "@vercel/analytics";

/**
 * Eventos propios para Vercel Web Analytics (plan Pro). Todos los nombres
 * viven aquí para que el panel no se llene de variantes del mismo evento.
 * Máximo dos propiedades por evento: es el límite del plan.
 *
 * La compra no está aquí: la registra el webhook de Bold en el servidor,
 * que es el único sitio donde un pago aprobado es seguro.
 */
type Events = {
  "Añadir a la bolsa": { vela: string; cantidad: number };
  "Comprar ahora": { vela: string; cantidad: number };
  "Pago iniciado": { total: number; unidades: number };
  "Suscripción": { pagina: string };
  "Sección vista": { seccion: string; pagina: string };
  "Clic externo": { destino: string; pagina: string };
};

export function trackEvent<E extends keyof Events>(name: E, props: Events[E]) {
  try {
    track(name, props);
  } catch {
    /* la analítica nunca rompe la tienda */
  }
}
