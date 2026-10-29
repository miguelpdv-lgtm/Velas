import Link from "next/link";
import type { Collection } from "@/lib/collections";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/shipping";
import { formatCOP } from "@/lib/money";
import { onTint } from "@/lib/color";
import { Media } from "./Media";
import { QuickAdd } from "./QuickAdd";
import { GuaranteeLine } from "./Guarantee";

/**
 * Compra rápida: las cuatro velas con foto, precio y botón, lo primero que
 * se ve al entrar a la colección. Quien llega de un anuncio decide en dos
 * segundos; la historia completa sigue más abajo.
 */
export function QuickBuy({ collection }: { collection: Collection }) {
  return (
    <section className="shell quick" aria-label="Compra rápida">
      <p className="quick-offer">
        Elige tu vela &middot; envío gratis desde {formatCOP(FREE_SHIPPING_THRESHOLD)}
      </p>
      <div className="quick-grid">
        {collection.products.map((product, i) => (
          <article
            key={product.slug}
            className="quick-card"
            style={{ ["--tint" as string]: product.tint, ["--on-tint" as string]: onTint(product.tint) }}
          >
            <Link href={`/objetos/${product.slug}`} className="quick-link">
              <div className="quick-frame">
                <Media
                  media={product.image}
                  sizes="(max-width: 760px) 50vw, 22vw"
                  priority={i < 2}
                  alt={`Vela ${product.name}`}
                />
              </div>
              <span className="quick-name">{product.name}</span>
              <span className="quick-scent">{product.scent}</span>
            </Link>
            <QuickAdd product={product} />
          </article>
        ))}
      </div>
      <GuaranteeLine />
    </section>
  );
}
