import { getImageProps } from "next/image";
import {
  isDarkTheme,
  type Collection,
  type Media as MediaType,
} from "@/lib/collections";
import { Headline } from "./Headline";
import { Reveal } from "./Motion";
import { NavTint } from "./NavTint";

/** El mismo corte que usa el CSS para el móvil. Los dos tienen que coincidir. */
const VERTICAL = "(max-width: 760px)";

/**
 * El fondo de la portada, con dirección de arte.
 *
 * Son dos composiciones distintas, no dos recortes: en escritorio las
 * cuatro velas vistas desde arriba van en fila sobre una órbita; en el
 * móvil, en dos pares sobre una elipse. Las dos se armaron en el lienzo de
 * diseño ("Hero web · PC" y "Hero web · Móvil") y se exportan a
 * public/colecciones/hero-pc.jpg y hero-movil.jpg. Las dos dejan libre el
 * tercio de abajo, que es donde va el texto.
 *
 * Se arma con `getImageProps` en vez de `<Image>` porque next/image no
 * admite art direction: da los mismos `srcSet` optimizados, pero deja
 * montar el `<picture>` a mano.
 */
function HeroImage({ media }: { media: MediaType }) {
  const comun = { alt: "", fill: true, priority: true, sizes: "100vw" } as const;
  const ancha = getImageProps({ ...comun, src: media.src }).props;
  const alta = media.portrait
    ? getImageProps({ ...comun, src: media.portrait.src }).props
    : null;

  return (
    <div
      className="lux-image"
      style={{
        ["--foco" as string]: media.focus ?? "center",
        ["--foco-vertical" as string]: media.portrait?.focus ?? "center",
      }}
    >
      <picture>
        {alta && <source media={VERTICAL} srcSet={alta.srcSet} sizes={alta.sizes} />}
        <img {...ancha} alt="" style={{ ...ancha.style, filter: media.filter }} />
      </picture>
    </div>
  );
}

/**
 * Portada. Sin botones, a propósito: la casa se presenta y nada más, como
 * la primera página de un catálogo impreso. Arriba, los cuatro mundos de la
 * colección; abajo y centrada, una sola frase con la misma letra de todos
 * los titulares del sitio (`Headline`).
 *
 * No repite nada de lo que viene después: el nombre de la colección, su
 * entrada y el reparto ya los dice la sección de la colección, y "objetos
 * de otros mundos" es del manifiesto. Lo único que invita a seguir es la
 * línea que baja.
 */
export function Hero({ collection }: { collection: Collection }) {
  return (
    <section
      data-section="portada"
      className="lux-hero"
      data-theme={collection.theme}
      style={{ ["--accent" as string]: collection.accent }}
      aria-label="LUMINNI"
    >
      <NavTint dark={isDarkTheme(collection.theme)} />
      <HeroImage media={collection.cover} />
      <div className="lux-veil" aria-hidden="true" />

      <div className="lux-content">
        <Reveal as="p" className="lux-eyebrow" delay={120}>
          Velas de autor <i aria-hidden="true" /> Hechas a mano en Colombia
        </Reveal>

        <Reveal as="span" mask delay={200}>
          <Headline as="h1" size="d-lg" className="lux-title" top="Enciende" em="otro mundo." />
        </Reveal>
      </div>

      <div className="lux-cue" aria-hidden="true">
        <i />
      </div>
    </section>
  );
}
