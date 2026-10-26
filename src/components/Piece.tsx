import Link from "next/link";
import { featuredMedia, pad, type Collection, type Product } from "@/lib/collections";
import { Media } from "./Media";
import { Reveal } from "./Motion";
import { PieceBuy } from "./PieceBuy";
import { onTint } from "@/lib/color";

/**
 * Un producto presentado como pieza expuesta: número, fotografía, nombre,
 * alias en español, fragancia y su descripción, con el precio y el botón
 * para añadirla al carrito sin entrar a su página. La foto y el nombre
 * llevan a la historia completa.
 */
export function Piece({
  product,
  collection,
  delay = 0,
  priority = false,
}: {
  product: Product;
  collection: Collection;
  delay?: number;
  /** La primera pieza visible de la página: su foto no espera al scroll. */
  priority?: boolean;
}) {
  const total = collection.products.length;

  return (
    <Reveal delay={delay}>
      <article
        className="piece"
        style={{ ["--tint" as string]: product.tint, ["--on-tint" as string]: onTint(product.tint) }}
      >
      <Link href={`/objetos/${product.slug}`} className="piece-link">
        <div className="piece-frame">
          <Media
            media={featuredMedia(product)}
            sizes="(max-width: 760px) 100vw, 45vw"
            priority={priority}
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
      <p className="piece-desc">{product.scentDescription}</p>
      <PieceBuy product={product} />
      </article>
    </Reveal>
  );
}
