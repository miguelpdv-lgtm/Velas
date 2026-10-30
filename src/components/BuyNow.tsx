"use client";

import { useRouter } from "next/navigation";
import { useBag } from "@/context/BagContext";

/** "Comprar ahora": deja la vela en la bolsa y lleva directo al checkout. */
export function BuyNowButton({
  slug,
  qty = 1,
  className = "cta-cart",
  children = "Comprar ahora",
}: {
  slug: string;
  qty?: number;
  className?: string;
  children?: React.ReactNode;
}) {
  const { buyNow } = useBag();
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        buyNow(slug, qty);
        router.push("/checkout");
      }}
    >
      {children}
    </button>
  );
}
