"use client";

import { useState } from "react";
import { useBag } from "@/context/BagContext";
import { formatCOP } from "@/lib/money";
import { pad, type Product } from "@/lib/collections";
import { saleLastDay, unitPrice } from "@/lib/pricing";
import { FREE_SHIPPING_THRESHOLD, lowestRate } from "@/lib/shipping";

/**
 * La foto del escenario vuela al carrito, pero solo si está en pantalla:
 * desde más abajo en la página volaría desde fuera de la vista, y entonces
 * el carrito se abre directamente.
 */
function visibleStage(): HTMLElement | null {
  const el = document.querySelector<HTMLElement>(".stage-frame");
  if (!el) return null;
  const r = el.getBoundingClientRect();
  const visible = r.bottom > 80 && r.top < window.innerHeight - 80;
  return visible ? el : null;
}

/**
 * La superficie de compra de la página de producto: la caja con precio,
 * cantidad y envío, y una barra fija abajo con el botón de añadir al
 * carrito, visible desde que se entra a la página.
 *
 * El precio tachado es solo para mostrar: lo que de verdad se cobra sale
 * de unitPrice() en /api/checkout, exactamente el mismo cálculo.
 */
export function AddToCart({ product }: { product: Product }) {
  const { add } = useBag();
  const [qty, setQty] = useState(1);
  const discounted = unitPrice(product);
  const onSale = discounted < product.priceCOP;
  const lastDay = saleLastDay(product);
  const addToCart = () => add(product.slug, qty, visibleStage());

  return (
    <>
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

        <button type="button" className="cta-cart" onClick={addToCart}>
          Añadir al carrito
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

      {/* Siempre a mano: la compra no espera a que se llegue a la caja. */}
      <div className="buybar" role="region" aria-label="Comprar">
        <div className="buybar-inner">
          <div className="buybar-info">
            <span className="buybar-name">{product.name}</span>
            <span className="buybar-price">
              {onSale && <s>{formatCOP(product.priceCOP)}</s>}
              {formatCOP(discounted)}
              {qty > 1 && <span className="buybar-qty"> &times; {qty}</span>}
            </span>
          </div>
          <button type="button" className="cta-cart buybar-cta" onClick={addToCart}>
            Añadir al carrito
          </button>
        </div>
      </div>
    </>
  );
}
