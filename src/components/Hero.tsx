import Link from "next/link";
import { isDarkTheme, pad, type Collection, type Product } from "@/lib/collections";
import { Media } from "./Media";
import { Headline } from "./Headline";
import { Reveal } from "./Motion";
import { NavTint } from "./NavTint";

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
      <div className="hero-image">
        <Media media={collection.cover} sizes="100vw" priority alt="" />
      </div>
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
