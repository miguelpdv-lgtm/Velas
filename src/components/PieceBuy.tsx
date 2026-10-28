"use client";

import { useBag } from "@/context/BagContext";
import { formatCOP } from "@/lib/money";
import type { Product } from "@/lib/collections";
import { unitPrice } from "@/lib/pricing";

/**
 * Precio y botón de compra de una pieza en la portada y en la colección:
 * para quien quiere comprar sin entrar a la historia. La foto de la tarjeta
 * es la que vuela al carrito.
 */
export function PieceBuy({ product }: { product: Product }) {
  const { add } = useBag();
  const price = unitPrice(product);
  const onSale = price < product.priceCOP;

  return (
    <>
    <div className="piece-buy">
      <div className="piece-price">
        <span className="piece-price-label">Precio especial</span>
        <span className="piece-price-value">
          {onSale && <s>{formatCOP(product.priceCOP)}</s>}
          {formatCOP(price)}
        </span>
      </div>
      <button
        type="button"
        className="cta-cart piece-cta"
        onClick={(e) =>
          add(
            product.slug,
            1,
            e.currentTarget.closest(".piece")?.querySelector<HTMLElement>(".piece-frame") ?? null,
          )
        }
      >
        Añadir al carrito
      </button>
    </div>
    <p className="piece-guarantee">Garantía de aroma · si no te enamora, te devolvemos tu dinero</p>
    </>
  );
}
