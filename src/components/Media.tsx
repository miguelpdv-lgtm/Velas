import Image from "next/image";
import type { Media as MediaType } from "@/lib/collections";

/**
 * Toda la fotografía del sitio pasa por aquí.
 *
 * Siempre `fill`, así que el contenedor manda: es el que define el recorte
 * (`aspect-ratio`) y debe tener `position: relative`. El encuadre lo decide
 * la foto con su `focus`, para que el motivo no se pierda al recortar.
 *
 * `media.preview` añade un sello "Próximamente" sobre la esquina: la cera
 * negra y el signo de interrogación son un recurso de diseño para no
 * revelar la decoración real todavía, y sin el sello alguien podría
 * confundirlo con el producto que va a recibir.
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
    <>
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
      {media.preview && (
        <span className="media-preview-tag" aria-hidden="true">
          <i />
          Próximamente
        </span>
      )}
    </>
  );
}
