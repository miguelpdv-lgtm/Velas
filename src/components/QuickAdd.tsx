"use client";

import { formatCOP } from "@/lib/money";
import type { Product } from "@/lib/collections";
import { unitPrice } from "@/lib/pricing";
import { BuyNowButton } from "./BuyNow";
import { AddToBagButton } from "./AddToBagButton";

/** Precio, "Comprar ahora" (directo al checkout) y, más pequeño, añadir al carrito. */
export function QuickAdd({ product }: { product: Product }) {
  return (
    <div className="quick-buy">
      <span className="quick-price">{formatCOP(unitPrice(product))}</span>
      <BuyNowButton slug={product.slug} className="cta-cart quick-cta" />
      <AddToBagButton slug={product.slug} card=".quick-card" frame=".quick-frame" />
    </div>
  );
}
