import { BRAND } from "@/lib/collections";

/** Enlace a WhatsApp de la casa con un mensaje ya escrito. */
export function waLink(message = "Hola LUMINNI, tengo una pregunta sobre las velas."): string {
  return `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(message)}`;
}

/** Garantía de aroma: plazo y condición, en un solo sitio. */
export const GUARANTEE = {
  days: 15,
  short: "Si no te enamora el aroma, te devolvemos tu dinero.",
} as const;
