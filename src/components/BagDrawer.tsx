"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useBag } from "@/context/BagContext";
import { formatCOP } from "@/lib/money";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/shipping";
import { Icon } from "./Icons";

export function Quantity({ qty, change }: { qty: number; change: (n: number) => void }) {
  return (
    <div className="qty">
      <button disabled={qty <= 1} aria-label="Quitar una" onClick={() => change(qty - 1)}>
        <Icon name="minus" size={15} />
      </button>
      <span aria-live="polite">{qty}</span>
      <button disabled={qty >= 6} aria-label="Añadir una" onClick={() => change(qty + 1)}>
        <Icon name="plus" size={15} />
      </button>
    </div>
  );
}

export function BagDrawer() {
  const { lines, count, subtotal, setQty, remove, close, isOpen } = useBag();
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (isOpen) drawer.current?.showModal();
    else drawer.current?.close();
  }, [isOpen]);
  return (
    <dialog
      ref={drawer}
      className="right-panel"
      onCancel={close}
      onClick={(e) => {
        if (e.target === drawer.current) close();
      }}
      aria-label="Tu bolsa"
    >
      <div className="panel">
        <div className="panel-title">
          <h2>Tu bolsa ({count})</h2>
          <button aria-label="Cerrar bolsa" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        {!count ? (
          <>
            <p>Tu bolsa está vacía.</p>
            <Link className="btn" href="/#coleccion" onClick={close}>
              Explorar aromas <Icon name="right" />
            </Link>
          </>
        ) : (
          <>
            {lines.map(({ product: p, slug, qty, lineTotal }) => (
              <div className="bag-item" key={slug}>
                <Image width={100} height={100} alt="" src={p.image.src} unoptimized />
                <div>
                  <Link href={`/objetos/${slug}`} onClick={close}>
                    <h3>{p.name}</h3>
                  </Link>
                  <small>{formatCOP(lineTotal)}</small>
                  <Quantity qty={qty} change={(n) => setQty(slug, n)} />
                </div>
                <button aria-label={`Eliminar ${p.name}`} onClick={() => remove(slug)}>
                  <Icon name="close" size={18} />
                </button>
              </div>
            ))}
            <div className="bag-foot">
              <div className="totals-row">
                <strong>Subtotal</strong>
                <strong>{formatCOP(subtotal)}</strong>
              </div>
              <p>
                {subtotal >= FREE_SHIPPING_THRESHOLD
                  ? "Tienes envío gratis."
                  : `Te faltan ${formatCOP(FREE_SHIPPING_THRESHOLD - subtotal)} para envío gratis.`}
              </p>
              <Link className="btn" href="/checkout" onClick={close}>
                Finalizar compra <Icon name="right" />
              </Link>
              <button className="under" onClick={close}>
                Seguir explorando
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
