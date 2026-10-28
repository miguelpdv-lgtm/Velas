"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Elementos con animaciones en bucle infinito. */
const LOOPS = ".lux-image, .lux-cue, .christmas-coming, .story-visual, .product-stage";

/**
 * Pone en pausa los bucles decorativos mientras están fuera de pantalla
 * (marca `data-offscreen`; el CSS hace el resto). En un PC modesto cada capa
 * animada cuesta en cada fotograma de scroll aunque no se vea.
 */
export function LoopPauser() {
  const pathname = usePathname();

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) e.target.removeAttribute("data-offscreen");
          else e.target.setAttribute("data-offscreen", "");
        }
      },
      { rootMargin: "120px 0px" },
    );
    const els = document.querySelectorAll(LOOPS);
    els.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      els.forEach((el) => el.removeAttribute("data-offscreen"));
    };
  }, [pathname]);

  return null;
}
