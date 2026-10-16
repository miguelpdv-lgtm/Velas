import type { Metadata } from "next";
import Link from "next/link";
import { pad } from "@/lib/collections";
import { getCurrentCollection, getUpcomingCollection } from "@/lib/catalog";
import { Hero } from "@/components/Hero";
import { Manifesto } from "@/components/Manifesto";
import { Piece } from "@/components/Piece";
import { StoryBand } from "@/components/StoryBand";
import { NextCollection } from "@/components/NextCollection";
import { Newsletter } from "@/components/Newsletter";
import { Headline } from "@/components/Headline";
import { Reveal } from "@/components/Motion";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  const collection = await getCurrentCollection();
  const upcoming = await getUpcomingCollection();
  const total = collection.products.length;

  return (
    <>
      <Hero collection={collection} />

      <Manifesto />

      <section
        className="shell section"
        data-theme={collection.theme}
        id="coleccion"
        data-section="colección"
        style={{ ["--accent" as string]: collection.accent }}
      >
        <div className="section-head">
          <div>
            <p className="meta meta-accent">La primera edición</p>
            <h2
              className="display d-md"
              style={{ marginTop: "0.75rem" }}
            >
              {collection.name}{" "}
              <span
                style={{
                  display: "inline",
                  color: "var(--ink-faint)",
                  fontSize: "0.53em",
                  letterSpacing: "-0.02em",
                }}
              >
                &middot; {collection.year}
              </span>
            </h2>
          </div>
          <p className="lede" style={{ textAlign: "right", maxWidth: "26ch" }}>
            {collection.intro}
          </p>
        </div>

        <div className="collection-title">
          <span className="display-number">
            {pad(1)}&mdash;{pad(total)}
          </span>
          <Reveal as="span" mask>
            <Headline
              top={collection.title.top}
              em={collection.title.em}
              size="d-lg"
            />
          </Reveal>
        </div>

        <div className="collection-grid">
          {collection.products.map((product, i) => (
            <Piece
              key={product.slug}
              product={product}
              collection={collection}
              delay={(i % 2) * 70}
            />
          ))}
        </div>

        <div className="collection-footer">
          <span className="meta">
            Edición limitada / {collection.products[0]?.weightG} g aprox. cada una
          </span>
          <Link href={`/colecciones/${collection.slug}`} className="cta">
            Ver la colección <span className="arrow">&#8600;</span>
          </Link>
        </div>
      </section>

      <StoryBand collection={collection} />

      {upcoming && <NextCollection collection={upcoming} />}

      <Newsletter />

    </>
  );
}
