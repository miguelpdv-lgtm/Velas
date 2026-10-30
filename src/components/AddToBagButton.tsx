"use client";

import { useBag } from "@/context/BagContext";

/**
 * "Añadir al carrito" secundario, más pequeño que "Comprar ahora": para
 * quien quiere llevar varias. La foto de la tarjeta vuela a la bolsa.
 */
export function AddToBagButton({ slug, card, frame }: { slug: string; card: string; frame: string }) {
  const { add } = useBag();
  return (
    <button
      type="button"
      className="cta-add-small"
      onClick={(e) => add(slug, 1, e.currentTarget.closest(card)?.querySelector<HTMLElement>(frame) ?? null)}
    >
      + Añadir al carrito
    </button>
  );
}
