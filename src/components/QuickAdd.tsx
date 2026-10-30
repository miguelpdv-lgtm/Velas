"use client";

import { formatCOP } from "@/lib/money";
import type { Product } from "@/lib/collections";
import { unitPrice } from "@/lib/pricing";
import { BuyNowButton } from "./BuyNow";

/** Precio y "Comprar ahora": de la tarjeta, directo al checkout. */
export function QuickAdd({ product }: { product: Product }) {
  return (
    <div className="quick-buy">
      <span className="quick-price">{formatCOP(unitPrice(product))}</span>
      <BuyNowButton slug={product.slug} className="cta-cart quick-cta" />
    </div>
  );
}
