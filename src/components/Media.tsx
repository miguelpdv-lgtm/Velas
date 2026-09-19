import Image from "next/image";
import type { Media as MediaType } from "@/lib/collections";

/**
 * Toda la fotografía del sitio pasa por aquí.
 *
 * Siempre `fill`, así que el contenedor manda: es el que define el recorte
 * (`aspect-ratio`) y debe tener `position: relative`. El encuadre lo decide
 * la foto con su `focus`, para que el motivo no se pierda al recortar.
 *
 * `media.preview` añade un sello explícito sobre la esquina: la cera negra
 * y el signo de interrogación son un recurso de diseño para no revelar la
 * decoración real todavía, no el producto que alguien va a recibir. El
 * sello lo dice en palabras -"por desbloquear"-, no con una etiqueta
 * ambigua tipo "Próximamente" que alguien podría leer como "la colección
 * sale pronto" sin entender que la propia foto no es la real.
 */
export function Media({
  media,
  sizes,
  priority = false,
  alt,
  className,
  fit = "cover",
}: {
  media: MediaType;
  /** Ancho que ocupará la imagen, para que Next elija la resolución. */
  sizes: string;
  priority?: boolean;
  /** Pásalo vacío cuando la imagen sea decorativa. */
  alt?: string;
  className?: string;
  /**
   * Recortar es lo normal y lo que quieren casi todos los huecos del
   * sitio, que son de proporción fija. `contain` lo pide quien enseña la
   * foto como objeto —hoy solo el escenario del producto— y no la propia
   * foto, para que no se cuele en la rejilla ni en el carrito.
   */
  fit?: "cover" | "contain";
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
          objectFit: fit,
          objectPosition: media.focus ?? "center",
          filter: media.filter,
        }}
      />
      {media.preview && (
        <span className="media-preview-tag" aria-hidden="true">
          <b>
            <i />
            Por desbloquear
          </b>
          <small>Color y diseño reales, próximamente</small>
        </span>
      )}
    </>
  );
}
