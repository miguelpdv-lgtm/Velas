"use client";

import { usePathname } from "next/navigation";
import { waLink } from "@/lib/contact";
import { WhatsAppIcon } from "@/components/Guarantee";

/** "pumpkin-king" → "Pumpkin King", para que el mensaje diga de qué vela se habla. */
const title = (slug: string) => slug.split("-").map((w) => w[0]?.toUpperCase() + w.slice(1)).join(" ");

/** Botón fijo de WhatsApp: siempre a mano para preguntar antes de comprar. */
export function WhatsAppFloat() {
  const pathname = usePathname() ?? "/";
  if (pathname.startsWith("/checkout")) return null;
  const slug = pathname.match(/^\/objetos\/([^/]+)/)?.[1];
  const message = slug
    ? `Hola LUMINNI, tengo una pregunta sobre ${title(slug)}.`
    : "Hola LUMINNI, tengo una pregunta sobre las velas.";
  return (
    <a
      className="wa-float"
      href={waLink(message)}
      target="_blank"
      rel="noreferrer"
      aria-label="Escríbenos por WhatsApp"
    >
      <WhatsAppIcon className="wa-float-icon" />
      <span className="wa-float-label">¿Dudas? Escríbenos</span>
    </a>
  );
}
