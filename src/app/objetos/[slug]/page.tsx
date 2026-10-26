import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BRAND,
  collectionLabel,
  featuredMedia,
  isDarkTheme,
  productShots,
  type Collection,
  type Product,
} from "@/lib/collections";
import { saleActive, unitPrice } from "@/lib/pricing";
import { SITE_URL, absoluteUrl } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { onTint } from "@/lib/color";
import { allProducts, locateProduct } from "@/lib/catalog";
import { ProductGallery } from "@/components/ProductGallery";
import { Reveal } from "@/components/Motion";
import { Headline } from "@/components/Headline";
import { AddToCart } from "@/components/AddToCart";
import { Newsletter } from "@/components/Newsletter";
import { NavTint } from "@/components/NavTint";
import { TrackViewContent } from "@/components/TrackViewContent";

type Params = { params: Promise<{ slug: string }> };

/**
 * La vela para Google: precio, disponibilidad y fotos, para que pueda
 * salir como resultado de producto. Más la miga de pan hasta su colección.
 */
function productSchema(product: Product, collection: Collection) {
  const url = absoluteUrl(`/objetos/${product.slug}`);
  const onSale = saleActive(product);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${url}#product`,
        name: product.name,
        alternateName: product.alias,
        description: [product.quote, ...product.story].join(" "),
        image: productShots(product).map((m) => absoluteUrl(m.src)),
        sku: product.slug,
        category: "Velas aromáticas",
        brand: { "@type": "Brand", name: BRAND.name },
        weight: { "@type": "QuantitativeValue", value: product.weightG, unitCode: "GRM" },
        offers: {
          "@type": "Offer",
          url,
          price: unitPrice(product),
          priceCurrency: "COP",
          ...(onSale && product.saleUntil
            ? { priceValidUntil: product.saleUntil.slice(0, 10) }
            : {}),
          availability:
            collection.status === "upcoming"
              ? "https://schema.org/PreOrder"
              : "https://schema.org/InStock",
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@id": `${SITE_URL}/#organization` },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: absoluteUrl("/") },
          {
            "@type": "ListItem",
            position: 2,
            name: collectionLabel(collection),
            item: absoluteUrl(`/colecciones/${collection.slug}`),
          },
          { "@type": "ListItem", position: 3, name: product.name, item: url },
        ],
      },
    ],
  };
}

/** Cada vela se genera de antemano y se regenera con el catálogo (ISR). */
export async function generateStaticParams() {
  return (await allProducts()).map(({ product }) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const found = await locateProduct(slug);
  if (!found) return { title: "No encontrado" };
  const { product, collection } = found;
  const title = `${product.name} — ${collectionLabel(collection)}`;
  const description = `${product.quote} ${product.scent}: ${product.scentDescription}`;
  const shot = featuredMedia(product);
  return {
    title,
    description,
    alternates: { canonical: `/objetos/${product.slug}` },
    openGraph: {
      type: "website",
      locale: "es_CO",
      siteName: BRAND.name,
      title,
      description,
      images: [{ url: shot.src, alt: shot.alt }],
    },
  };
}

export default async function ObjectPage({ params }: Params) {
  const { slug } = await params;
  const found = await locateProduct(slug);
  if (!found) notFound();

  const { product, collection, position, prev, next } = found;

  return (
    <div
      data-theme={collection.theme}
      style={{
        ["--accent" as string]: product.tint,
        ["--tint" as string]: product.tint,
        ["--on-tint" as string]: onTint(product.tint),
      }}
    >
      <JsonLd data={productSchema(product, collection)} />
      <NavTint dark={isDarkTheme(collection.theme)} />
      <TrackViewContent slug={product.slug} name={product.name} price={unitPrice(product)} />
      {/* La página abre con la historia, nunca con el precio. */}
      <div className="shell product-opening">
        <Reveal as="p" className="meta meta-accent">
          {collection.name} &middot; {position}
        </Reveal>
        <Reveal as="span" mask delay={50}>
          <Headline
            as="h1"
            size="d-lg"
            top={product.display.top}
            em={product.display.em}
          />
        </Reveal>
        <Reveal as="p" className="meta" delay={100}>
          &ldquo;{product.alias}&rdquo; &middot; {product.inspiration}
        </Reveal>
        <Reveal as="p" className="narrative" delay={150}>
          {product.quote}
        </Reveal>
      </div>

      <ProductGallery
        shots={productShots(product)}
        initial={product.featuredShot}
        alt={`${product.name}, ${collectionLabel(collection)}`}
      />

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

          <AddToCart product={product} />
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
