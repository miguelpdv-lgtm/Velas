import Link from "next/link";
import { getImageProps } from "next/image";
import {
  isDarkTheme,
  pad,
  type Collection,
  type Media as MediaType,
  type Product,
} from "@/lib/collections";
import { Headline } from "./Headline";
import { Reveal } from "./Motion";
import { NavTint } from "./NavTint";

/** El mismo corte que usa el CSS para el móvil. Los dos tienen que coincidir. */
const VERTICAL = "(max-width: 760px)";

/**
 * La foto de la portada, con dirección de arte.
 *
 * El resto del sitio recorta una sola imagen y encuadra con `focus`, pero
 * aquí el hueco pasa de muy apaisado en escritorio a muy vertical en el
 * móvil, y ningún recorte de la apaisada sobrevive a eso: la vela se queda
 * sin sitio. Cuando la portada trae `portrait`, el navegador elige entre
 * dos fotografías distintas —no dos recortes— con un `<picture>`.
 *
 * Se arma con `getImageProps` en vez de `<Image>` porque next/image no
 * admite art direction: da los mismos `srcSet` optimizados, pero deja
 * montar el `<picture>` a mano. El encuadre de cada una viaja en variables
 * CSS, que es lo único que puede cambiar con la media query.
 */
function HeroImage({ media }: { media: MediaType }) {
  const comun = { alt: "", fill: true, priority: true, sizes: "100vw" } as const;
  const ancha = getImageProps({ ...comun, src: media.src }).props;
  const alta = media.portrait
    ? getImageProps({ ...comun, src: media.portrait.src }).props
    : null;

  const foco = media.focus ?? "center";

  return (
    <div
      className="hero-image"
      style={{
        ["--foco" as string]: foco,
        ["--foco-vertical" as string]: media.portrait?.focus ?? (alta ? "center" : foco),
      }}
    >
      <picture>
        {alta && <source media={VERTICAL} srcSet={alta.srcSet} sizes={alta.sizes} />}
        <img {...ancha} alt="" style={{ ...ancha.style, filter: media.filter }} />
      </picture>

      {media.preview && (
        <span className="media-preview-tag" aria-hidden="true">
          <b>
            <i />
            Por desbloquear
          </b>
          <small>Color y diseño reales, próximamente</small>
        </span>
      )}
    </div>
  );
}

/**
 * Portada. Fotografía a sangre, composición a la izquierda e índice vertical
 * al margen. El degradado lateral hunde el lado izquierdo de la imagen: eso
 * es lo que mantiene el titular legible sin oscurecer la foto entera.
 */
export function Hero({
  collection,
  product,
}: {
  collection: Collection;
  product: Product;
}) {
  return (
    <section
      className="hero"
      data-theme={collection.theme}
      style={{ ["--accent" as string]: product.tint }}
      aria-label="Historia destacada"
    >
      <NavTint dark={isDarkTheme(collection.theme)} />
      <HeroImage media={collection.cover} />
      <div className="hero-overlay" aria-hidden="true" />

      <div className="hero-content">
        <Reveal as="p" className="meta meta-accent">
          {collection.name} &middot; {pad(product.index)}
        </Reveal>

        <Reveal as="span" mask delay={120}>
          <Headline
            as="h1"
            size="d-xl"
            className="hero-title"
            top={product.display.top}
            em={product.display.em}
          />
        </Reveal>

        <Reveal as="p" className="hero-scent" delay={320}>
          {product.scent}
        </Reveal>

        <Reveal as="p" className="hero-copy" delay={400}>
          Una historia de especias, humo
          <br />y noches de otoño.
        </Reveal>

        <Reveal delay={500}>
          <Link href={`/objetos/${product.slug}`} className="cta">
            Descubrir la historia <span className="arrow">&#8600;</span>
          </Link>
        </Reveal>
      </div>

      <div className="hero-index" aria-hidden="true">
        {pad(product.index)} <span>/</span> {pad(collection.products.length)}
      </div>

      <p className="hero-note" aria-hidden="true">
        Una casa de objetos aromáticos
        <br />y otras historias
      </p>

      <div className="scroll-cue" aria-hidden="true">
        <i />
        Desliza para entrar
      </div>
    </section>
  );
}
