import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BRAND, collectionLabel, isDarkTheme, pad } from "@/lib/collections";
import { getCatalog, getCollection } from "@/lib/catalog";
import { Piece } from "@/components/Piece";
import { Headline } from "@/components/Headline";
import { Reveal } from "@/components/Motion";
import { NextCollection } from "@/components/NextCollection";
import { Newsletter } from "@/components/Newsletter";
import { NavTint } from "@/components/NavTint";
import { QuickBuy } from "@/components/QuickBuy";

type Params = { params: Promise<{ slug: string }> };

/** Cada colección se genera de antemano y se regenera con el catálogo (ISR). */
export async function generateStaticParams() {
  return (await getCatalog()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) return { title: "No encontrado" };
  const title = collectionLabel(collection);
  return {
    title,
    description: collection.intro,
    alternates: { canonical: `/colecciones/${collection.slug}` },
    openGraph: {
      type: "website",
      locale: "es_CO",
      siteName: BRAND.name,
      title,
      description: collection.intro,
      images: [{ url: collection.cover.src, alt: collection.cover.alt }],
    },
  };
}

export default async function CollectionPage({ params }: Params) {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) notFound();

  const unreleased = collection.status === "upcoming";
  const total = collection.products.length;

  return (
    <div
      data-theme={collection.theme}
      style={{ ["--accent" as string]: collection.accent }}
    >
      <NavTint dark={isDarkTheme(collection.theme)} />
      {unreleased ? (
        <NextCollection collection={collection} />
      ) : (
        <>
          <header className="shell page-head collection-head">
            <Reveal as="p" className="meta meta-accent">
              Luminni &middot; {collection.number}
            </Reveal>
            <Reveal as="span" mask delay={50}>
              <h1 className="display d-lg">
                {collection.name}
                <span className="em">&middot; {collection.year}</span>
              </h1>
            </Reveal>
            <Reveal delay={110}>
              <p className="lede">{collection.intro}</p>
            </Reveal>
          </header>

          <QuickBuy collection={collection} />

          <section className="shell section">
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
                priority={i === 0}
              />
            ))}
          </div>

          <div className="collection-footer">
            <span className="meta">
              {pad(total)} objetos &middot; edición numerada &middot;{" "}
              {collection.products[0]?.weightG} g aprox. cada una
            </span>
            <span className="meta">Hecho a mano en Colombia</span>
          </div>
          </section>
        </>
      )}

      <Newsletter />
    </div>
  );
}
