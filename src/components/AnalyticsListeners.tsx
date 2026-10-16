"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/lib/analytics";

/** A dónde lleva un enlace que sale del sitio, en una palabra. */
function destination(href: string): string | null {
  if (href.startsWith("mailto:")) return "email";
  if (href.startsWith("tel:")) return "teléfono";
  let host: string;
  try {
    const url = new URL(href, window.location.href);
    if (url.origin === window.location.origin) return null;
    host = url.hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
  if (host.includes("instagram")) return "instagram";
  if (host.includes("tiktok")) return "tiktok";
  if (host === "wa.me" || host.includes("whatsapp")) return "whatsapp";
  return host;
}

/**
 * Lo que las visitas por página no cuentan:
 *
 * - Qué secciones de una página llegan a verse: cada `[data-section]` manda
 *   "Sección vista" la primera vez que entra en pantalla en esa visita.
 * - Los clics que salen del sitio: Instagram, TikTok, WhatsApp, correo.
 */
export function AnalyticsListeners() {
  const pathname = usePathname();

  useEffect(() => {
    const seen = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const name = (entry.target as HTMLElement).dataset.section;
          observer.unobserve(entry.target);
          if (!name || seen.has(name)) continue;
          seen.add(name);
          trackEvent("Sección vista", { seccion: name, pagina: pathname });
        }
      },
      // Cuenta cuando al menos un tercio de la sección se ve.
      { threshold: 0.33 },
    );
    // Espera a que la página nueva esté montada antes de buscar secciones.
    const frame = requestAnimationFrame(() => {
      document.querySelectorAll("[data-section]").forEach((el) => observer.observe(el));
    });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!link) return;
      const dest = destination(link.getAttribute("href") ?? "");
      if (dest) trackEvent("Clic externo", { destino: dest, pagina: pathname });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [pathname]);

  return null;
}
