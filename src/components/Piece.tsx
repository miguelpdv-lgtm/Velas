import Link from "next/link";
import { featuredMedia, pad, type Collection, type Product } from "@/lib/collections";
import { Media } from "./Media";
import { Reveal } from "./Motion";

/**
 * Un producto presentado como pieza expuesta: número, fotografía, nombre,
 * alias en español y fragancia. Sin precio ni botones — eso vive en la
 * página del producto.
 */
export function Piece({
  product,
  collection,
  delay = 0,
}: {
  product: Product;
  collection: Collection;
  delay?: number;
}) {
  const total = collection.products.length;

  return (
    <Reveal delay={delay}>
      <Link
        href={`/objetos/${product.slug}`}
        className="piece"
        style={{ ["--tint" as string]: product.tint }}
      >
        <div className="piece-frame">
          <Media
            media={featuredMedia(product)}
            sizes="(max-width: 760px) 100vw, 45vw"
            alt={`${product.name} — ${collection.name} ${collection.year}`}
          />
          <span className="piece-enter">
            Entrar en la historia <b aria-hidden="true">&#8599;</b>
          </span>
        </div>

        <div className="piece-meta">
          <span className="num">
            {pad(product.index)} / {pad(total)}
          </span>
          <h3 className="piece-name">{product.name}</h3>
          <small className="piece-alias">&ldquo;{product.alias}&rdquo;</small>
          <p className="piece-scent">{product.scent}</p>
        </div>
      </Link>
    </Reveal>
  );
}
