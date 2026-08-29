"use client";

import { useEffect } from "react";

/**
 * La navbar es transparente hasta el scroll y vive fuera de cualquier
 * sección con tema (ver Nav.tsx), así que no puede saber por sí sola si la
 * parte de arriba de la página actual es oscura o clara. Las páginas cuyo
 * tope depende de `collection.theme` (Hero, detalle de colección, detalle
 * de producto) montan esto para avisarle.
 */
export function NavTint({ dark }: { dark: boolean }) {
  useEffect(() => {
    document.body.dataset.navDarkTop = dark ? "true" : "false";
    return () => {
      delete document.body.dataset.navDarkTop;
    };
  }, [dark]);

  return null;
}
