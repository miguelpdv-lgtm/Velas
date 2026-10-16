import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { Media } from "@/components/Media";
import { Headline } from "@/components/Headline";
import { Reveal } from "@/components/Motion";
import { Newsletter } from "@/components/Newsletter";

export const metadata: Metadata = {
  title: "Colecciones",
  description:
    "Cada colección de Luminni es un mundo, publicado como edición numerada.",
  alternates: { canonical: "/colecciones" },
};

export default async function CollectionsPage() {
  const collections = await getCatalog();

  return (
    <div data-theme="bone">
      <header className="shell page-head">
        <Reveal as="p" className="meta">
          El archivo
        </Reveal>
        <Reveal as="span" mask delay={50}>
          <Headline as="h1" top="Cada colección" em="es un mundo." />
        </Reveal>
        <Reveal delay={110}>
          <p className="lede">
            Cada colección tiene sus propios personajes, su paleta y su
            numeración. Se abren, se cierran y no se reimprimen.
          </p>
        </Reveal>
      </header>

      <section className="shell section">
        <ul style={{ display: "grid", gap: "clamp(64px, 10vh, 130px)" }}>
          {collections.map((collection, i) => {
            const released = collection.status !== "upcoming";

            return (
              <li key={collection.slug}>
                <Reveal delay={i * 60}>
                  <Link
                    href={`/colecciones/${collection.slug}`}
                    className="collection-link"
                    style={{
                      ["--accent" as string]: collection.accent,
                      display: "grid",
                      gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
                      gap: "clamp(32px, 5vw, 90px)",
                      alignItems: "center",
                    }}
                  >
                    <div
                      className="story-visual"
                      style={{
                        aspectRatio: "1 / 1",
                        minHeight: 0,
                        opacity: released ? 1 : 0.75,
                        filter: released ? "none" : "blur(5px)",
                      }}
                    >
                      <Media
                        media={collection.cover}
                        sizes="(max-width: 760px) 100vw, 45vw"
                        alt=""
                      />
                    </div>

                    <div>
                      <p className="meta meta-accent">
                        Luminni &middot; {collection.number}
                        {!released && " · Sin publicar"}
                      </p>
                      <h2
                        className="display d-md"
                        style={{ marginBlock: "1rem 1.25rem" }}
                      >
                        {collection.name}
                        <span className="em">&middot; {collection.year}</span>
                      </h2>
                      <p className="lede" style={{ marginBottom: "2rem" }}>
                        {collection.intro}
                      </p>
                      <span className="cta">
                        {released ? "Entrar en la colección" : "Descubrir pronto"}{" "}
                        <span className="arrow">&#8600;</span>
                      </span>
                    </div>
                  </Link>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </section>

      <Newsletter />
    </div>
  );
}
