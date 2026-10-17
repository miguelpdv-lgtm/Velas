"use client";

import { useState } from "react";
import { useBag } from "@/context/BagContext";
import { formatCOP } from "@/lib/money";
import { pad, type Product } from "@/lib/collections";
import { saleLastDay, unitPrice } from "@/lib/pricing";
import { FREE_SHIPPING_THRESHOLD, lowestRate } from "@/lib/shipping";

/**
 * La única superficie transaccional de la página de producto. El precio y
 * la cantidad van en voz baja; la llamada a la acción habla el idioma de
 * la marca, no el del carrito.
 *
 * El precio tachado es solo para mostrar: lo que de verdad se cobra sale
 * de unitPrice() en /api/checkout, exactamente el mismo cálculo.
 */
export function AddToCollection({ product }: { product: Product }) {
  const { add } = useBag();
  const [qty, setQty] = useState(1);
  const discounted = unitPrice(product);
  const onSale = discounted < product.priceCOP;
  const lastDay = saleLastDay(product);

  return (
    <div className="purchase">
      <div className="purchase-row">
        <span className="purchase-price">
          {onSale && (
            <s className="purchase-price-full">{formatCOP(product.priceCOP)}</s>
          )}
          {formatCOP(discounted)}
        </span>
        <span className="meta">{product.weightG} g aprox.</span>
      </div>

      {onSale && (
        <p className="launch-note">
          Descuento de lanzamiento · {formatCOP(product.priceCOP - discounted)}{" "}
          menos{lastDay && ` hasta el ${lastDay}`}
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
        onClick={() =>
          // La foto del escenario es la que vuela a la bolsa.
          add(product.slug, qty, document.querySelector<HTMLElement>(".stage-frame"))
        }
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
        <br />
        Devoluciones solo por daño en el transporte; una vela encendida no
        tiene garantía.
      </p>
    </div>
  );
}
