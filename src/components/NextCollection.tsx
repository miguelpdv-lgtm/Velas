import Link from "next/link";
import type { Collection } from "@/lib/collections";
import { Media } from "./Media";
import { Headline } from "./Headline";
import { Reveal } from "./Motion";

/**
 * Anticipación, no catálogo. Nada se revela salvo una imagen velada, un
 * nombre y una temporada. Tema "clay": el gris cálido rompe la noche y
 * anuncia que el mundo siguiente es otro.
 */
export function NextCollection({ collection }: { collection: Collection }) {
  return (
    <section
      data-section="próxima colección"
      className="next-story shell christmas-coming"
      data-theme={collection.theme}
    >
      <div className="christmas-lights" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} />
        ))}
      </div>
      <p className="section-marker" style={{ marginBottom: "2.5rem" }}>
        <span>Próxima historia</span>
        <i />
        <span>Muy pronto</span>
      </p>

      <div className="next-content">
        <Reveal as="p" className="meta">
          Un nuevo mundo está tomando forma
        </Reveal>

        <Reveal as="span" mask delay={60}>
          <Headline
            top={collection.name}
            em={`· ${collection.year}`}
            size="d-xl"
          />
        </Reveal>

        <Reveal as="p" className="next-copy" delay={140}>
          {collection.intro}
        </Reveal>

        <Reveal delay={190}>
          <Link href={`/colecciones/${collection.slug}`} className="cta">
            Descubrir pronto <span className="arrow">&#8599;</span>
          </Link>
        </Reveal>
      </div>

      {/* La imagen va rotada y en multiply: se hunde en el papel en vez de
          posarse encima, que es lo que la vuelve un fragmento y no un
          anuncio. */}
      <div className="next-visual" aria-hidden="true">
        <Media
          media={collection.cover}
          sizes="(max-width: 1024px) 0px, 45vw"
          alt=""
        />
      </div>

      <p className="stamp next-stamp" aria-hidden="true">
        LUMINNI
        <small>COLECCIÓN II</small>
      </p>
    </section>
  );
}
