import { notFound, redirect } from "next/navigation";
import { findProduct } from "@/lib/catalog";
import { Product } from "@/components/Product";
import { Collection } from "@/components/Collection";
import { JsonLd } from "@/components/JsonLd";
import { unitPrice } from "@/lib/pricing";
import { absoluteUrl } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const found = await findProduct((await params).slug);
  if (!found) return {};
  const p = found.product;
  return {
    title: p.name,
    description: p.description,
    alternates: { canonical: `/objetos/${p.slug}` },
    openGraph: { images: [p.image.src] },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const found = await findProduct(slug);
  if (!found) {
    if (["pumpkin-king", "strange-man", "the-lost-bride", "the-lonely-creature"].includes(slug))
      redirect("/colecciones");
    notFound();
  }
  const p = found.product;
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: p.name,
          description: p.description,
          image: absoluteUrl(p.image.src),
          brand: { "@type": "Brand", name: "LUMINNI" },
          offers: p.available
            ? {
                "@type": "Offer",
                priceCurrency: "COP",
                price: unitPrice(p),
                url: absoluteUrl(`/objetos/${slug}`),
                availability: "https://schema.org/InStock",
              }
            : undefined,
        }}
      />
      <Product key={p.slug} product={p} />
      <Collection />
    </>
  );
}
