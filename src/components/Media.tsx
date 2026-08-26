import Image from "next/image";
import type { Media as MediaType } from "@/lib/collections";

/**
 * Toda la fotografía del sitio pasa por aquí.
 *
 * Siempre `fill`, así que el contenedor manda: es el que define el recorte
 * (`aspect-ratio`) y debe tener `position: relative`. El encuadre lo decide
 * la foto con su `focus`, para que el motivo no se pierda al recortar.
 *
 * Hoy las fuentes son de Unsplash; cuando existan las fotos propias solo
 * cambia el `src` en collections.ts.
 */
export function Media({
  media,
  sizes,
  priority = false,
  alt,
  className,
}: {
  media: MediaType;
  /** Ancho que ocupará la imagen, para que Next elija la resolución. */
  sizes: string;
  priority?: boolean;
  /** Pásalo vacío cuando la imagen sea decorativa. */
  alt?: string;
  className?: string;
}) {
  return (
    <Image
      src={media.src}
      alt={alt ?? media.alt}
      fill
      sizes={sizes}
      priority={priority}
      className={className}
      style={{
        objectFit: "cover",
        objectPosition: media.focus ?? "center",
        filter: media.filter,
      }}
    />
  );
}
