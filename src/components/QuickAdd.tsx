"use client";

import { useBag } from "@/context/BagContext";
import { formatCOP } from "@/lib/money";
import type { Product } from "@/lib/collections";
import { unitPrice } from "@/lib/pricing";

/** Precio y botón de la compra rápida. La foto de la tarjeta vuela al carrito. */
export function QuickAdd({ product }: { product: Product }) {
  const { add } = useBag();
  return (
    <div className="quick-buy">
      <span className="quick-price">{formatCOP(unitPrice(product))}</span>
      <button
        type="button"
        className="cta-cart quick-cta"
        onClick={(e) =>
          add(
            product.slug,
            1,
            e.currentTarget.closest(".quick-card")?.querySelector<HTMLElement>(".quick-frame") ?? null,
          )
        }
      >
        Añadir al carrito
      </button>
    </div>
  );
}
