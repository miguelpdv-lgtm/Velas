import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  allProducts,
  collectionLabel,
  isDarkTheme,
  locateProduct,
} from "@/lib/collections";
import { Media } from "@/components/Media";
import { Reveal } from "@/components/Motion";
import { Headline } from "@/components/Headline";
import { AddToCollection } from "@/components/AddToCollection";
import { Newsletter } from "@/components/Newsletter";
import { NavTint } from "@/components/NavTint";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return allProducts().map(({ product }) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const found = locateProduct(slug);
  if (!found) return { title: "No encontrado" };
  return {
    title: `${found.product.name} — ${collectionLabel(found.collection)}`,
    description: `${found.product.quote} ${found.product.scent}: ${found.product.scentDescription}`,
  };
}

export default async function ObjectPage({ params }: Params) {
  const { slug } = await params;
  const found = locateProduct(slug);
  if (!found) notFound();

  const { product, collection, position, prev, next } = found;

  return (
    <div
      data-theme={collection.theme}
      style={{
        ["--accent" as string]: product.tint,
        ["--tint" as string]: product.tint,
      }}
    >
      <NavTint dark={isDarkTheme(collection.theme)} />
      {/* La página abre con la historia, nunca con el precio. */}
      <div className="shell product-opening">
        <Reveal as="p" className="meta meta-accent">
          {collection.name} &middot; {position}
        </Reveal>
        <Reveal as="span" mask delay={80}>
          <Headline
            as="h1"
            size="d-lg"
            top={product.display.top}
            em={product.display.em}
          />
        </Reveal>
        <Reveal as="p" className="meta" delay={160}>
          &ldquo;{product.alias}&rdquo; &middot; {product.inspiration}
        </Reveal>
        <Reveal as="p" className="narrative" delay={240}>
          {product.quote}
        </Reveal>
      </div>

      <div className="product-stage">
        <Media
          media={product.image}
          sizes="100vw"
          priority
          alt={`${product.name}, ${collectionLabel(collection)}`}
        />
      </div>

      {/* Las demás vistas del objeto, cuando las hay. La primera sigue
          siendo la de arriba: aquí no se repite. */}
      {product.gallery && product.gallery.length > 0 && (
        <div className="product-gallery">
          {product.gallery.map((shot, i) => (
            <Reveal key={shot.src} className="product-shot" delay={i * 90}>
              <Media
                media={shot}
                sizes="(max-width: 760px) 100vw, 50vw"
                alt={shot.alt}
              />
            </Reveal>
          ))}
        </div>
      )}

      <div className="shell">
        <div className="product-detail">
          <div>
            <Reveal className="detail-block">
              <span className="detail-label">La historia</span>
              <div className="body-copy">
                {product.story.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </Reveal>

            <Reveal className="detail-block">
              <span className="detail-label">La fragancia</span>
              <h2 className="scent-name">{product.scent}</h2>
              <div className="body-copy">
                <p>{product.scentDescription}</p>
              </div>

              <dl className="notes">
                <div>
                  <dt className="meta">Salida</dt>
                  <dd>{product.notes.salida}</dd>
                </div>
                <div>
                  <dt className="meta">Corazón</dt>
                  <dd>{product.notes.corazon}</dd>
                </div>
                <div>
                  <dt className="meta">Fondo</dt>
                  <dd>{product.notes.fondo}</dd>
                </div>
              </dl>
            </Reveal>

            <Reveal className="detail-block">
              <span className="detail-label">El objeto</span>
              <dl className="specs">
                {product.object.map((spec) => (
                  <div key={spec.label}>
                    <dt className="meta">{spec.label}</dt>
                    <dd>{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          <AddToCollection product={product} />
        </div>

        {/* La numeración es la señalización de la colección. */}
        <nav className="story-nav" aria-label="Colección">
          <Link href={`/objetos/${prev.slug}`} className="prev link-quiet">
            <span className="meta">&larr; La historia anterior</span>
            <span className="story-nav-name">{prev.name}</span>
          </Link>

          <span className="meta meta-strong">{position}</span>

          <Link href={`/objetos/${next.slug}`} className="next link-quiet">
            <span className="meta">La siguiente historia &rarr;</span>
            <span className="story-nav-name">{next.name}</span>
          </Link>
        </nav>

        <div
          className="section-head"
          style={{ marginTop: "clamp(48px,8vh,90px)" }}
        >
          <p className="meta">{collectionLabel(collection)}</p>
          <Link
            href={`/colecciones/${collection.slug}`}
            className="meta link-draw"
          >
            Las cuatro historias
          </Link>
        </div>
      </div>

      <Newsletter />
    </div>
  );
}
