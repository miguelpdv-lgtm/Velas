import Link from "next/link";
import { featuredMedia, type Collection } from "@/lib/collections";
import { Media } from "./Media";
import { Headline } from "./Headline";
import { Reveal } from "./Motion";

/**
 * El puente entre la colección y el resto de la casa: por qué existen
 * estos objetos. Usa el tema de la propia colección — la habitación
 * cambia de ánimo según la colección, no según una oscuridad fija.
 */
export function StoryBand({ collection }: { collection: Collection }) {
  // La tercera pieza es la más atmosférica de la colección; su foto es la
  // que mejor funciona a media página sin competir con el texto.
  const feature = collection.products[2] ?? collection.products[0];

  return (
    <section
      data-section="historia"
      className="story-section"
      data-theme={collection.theme}
      style={{
        ["--accent" as string]: feature?.tint ?? collection.accent,
        ["--tint" as string]: feature?.tint ?? collection.accent,
      }}
    >
      <div className="story-visual">
        {feature && (
          <Media
            media={featuredMedia(feature)}
            sizes="(max-width: 1024px) 100vw, 55vw"
            alt=""
          />
        )}
      </div>

      <div className="story-copy">
        <Reveal as="p" className="meta meta-accent">
          El objeto como personaje
        </Reveal>

        <Reveal as="span" mask delay={60}>
          <Headline size="d-md" top="Cada llama esconde" em="una historia." />
        </Reveal>

        <Reveal as="p" delay={140}>
          Entre el aroma de una habitación y el recuerdo que deja aparece un
           personaje. Luminni crea los objetos que te permiten conocerlo.
        </Reveal>

        <Reveal delay={190}>
          <Link href={`/colecciones/${collection.slug}`} className="cta">
            Explorar las historias <span className="arrow">&#8600;</span>
          </Link>
        </Reveal>

        <span className="story-index" aria-hidden="true">
          II &mdash; IV
        </span>
      </div>
    </section>
  );
}
