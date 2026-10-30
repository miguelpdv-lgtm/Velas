"use client";

import { formatCOP } from "@/lib/money";
import type { Product } from "@/lib/collections";
import { unitPrice } from "@/lib/pricing";
import { BuyNowButton } from "./BuyNow";
import { AddToBagButton } from "./AddToBagButton";

/**
 * Precio y botón de compra de una pieza en la portada y en la colección:
 * para quien quiere comprar sin entrar a la historia: "Comprar ahora" lleva
 * directo al checkout; "Añadir al carrito", más pequeño, para llevar varias.
 */
export function PieceBuy({ product }: { product: Product }) {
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
      <div className="piece-actions">
        <BuyNowButton slug={product.slug} className="cta-cart piece-cta" />
        <AddToBagButton slug={product.slug} card=".piece" frame=".piece-frame" />
      </div>
    </div>
    <p className="piece-guarantee">Garantía de aroma · si no te enamora, te devolvemos tu dinero</p>
    </>
  );
}
