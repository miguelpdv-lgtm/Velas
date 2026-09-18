"use client";

import { useState } from "react";
import { useBag } from "@/context/BagContext";
import { formatCOP } from "@/lib/money";
import { pad, type Product } from "@/lib/collections";
import { LAUNCH_DISCOUNT_COP, launchPrice } from "@/lib/pricing";
import { FREE_SHIPPING_THRESHOLD, lowestRate } from "@/lib/shipping";

/**
 * La única superficie transaccional de la página de producto. El precio y
 * la cantidad van en voz baja; la llamada a la acción habla el idioma de
 * la marca, no el del carrito.
 *
 * El precio tachado es solo para mostrar: lo que de verdad se cobra sale
 * de launchPrice() en /api/checkout, exactamente el mismo cálculo.
 */
export function AddToCollection({ product }: { product: Product }) {
  const { add } = useBag();
  const [qty, setQty] = useState(1);
  const discounted = launchPrice(product.priceCOP);
  const onSale = discounted < product.priceCOP;

  return (
    <div className="purchase">
      <div className="purchase-row">
        <span className="purchase-price">
          {onSale && (
            <s className="purchase-price-full">{formatCOP(product.priceCOP)}</s>
          )}
          {formatCOP(discounted)}
        </span>
        <span className="meta">147 g</span>
      </div>

      {onSale && (
        <p className="launch-note">
          Descuento de lanzamiento · {formatCOP(LAUNCH_DISCOUNT_COP)} menos
          hasta el 31 de octubre
        </p>
      )}

      {/* Solo para los personajes que todavía no se revelan. En cuanto una
          vela tiene su fotografía real, `image.preview` desaparece de
          collections.ts y con él esta advertencia. */}
      {product.image.preview && (
        <p className="preview-disclosure">
          La vela se muestra en negro, con un signo de interrogación en vez de
          su decoración: es un personaje por desbloquear, a propósito. El
          color y el diseño reales se revelan antes del lanzamiento —{" "}
          <strong>esta foto no es el producto terminado</strong>.
        </p>
      )}

      <div className="purchase-row">
        <span className="meta">Cantidad</span>
        <div className="qty">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1}
            aria-label="Disminuir cantidad"
          >
            &minus;
          </button>
          <span aria-live="polite">{pad(qty)}</span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(6, q + 1))}
            disabled={qty >= 6}
            aria-label="Aumentar cantidad"
          >
            +
          </button>
        </div>
      </div>

      <button
        type="button"
        className="cta-solid"
        onClick={() => add(product.slug, qty)}
      >
        Añadir a la colección <span aria-hidden="true">&#8599;</span>
      </button>

      <p className="shipping-note">
        Se despacha aprox. 2 días después de la compra.
        <br />
        Envío nacional desde {formatCOP(lowestRate())} &middot; gratis sobre{" "}
        {formatCOP(FREE_SHIPPING_THRESHOLD)}.
        <br />
        Pagos con tarjeta, PSE, Nequi y Bancolombia.
      </p>
    </div>
  );
}
