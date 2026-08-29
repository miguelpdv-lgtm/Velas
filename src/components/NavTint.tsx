"use client";

import { useEffect } from "react";

/**
 * El nav vive fuera de cualquier sección con `data-theme`, así que no hay
 * forma de que su CSS sepa si el tope de la página actual es oscuro (el
 * hero de la home) o claro (casi todo lo demás). Este componente lo avisa:
 * cada página/sección que lo monta declara si su tope es oscuro, y eso
 * queda en un atributo del body que el nav sí puede leer.
 */
export function NavTint({ dark }: { dark: boolean }) {
  useEffect(() => {
    if (!dark) return;
    document.body.dataset.navDarkTop = "true";
    return () => {
      delete document.body.dataset.navDarkTop;
    };
  }, [dark]);

  return null;
}
