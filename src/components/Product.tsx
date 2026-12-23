"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useBag } from "@/context/BagContext";
import { type Product as Candle } from "@/lib/collections";
import { formatCOP } from "@/lib/money";
import { unitPrice } from "@/lib/pricing";
import { GUARANTEE, waLink } from "@/lib/contact";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/shipping";
import { Quantity } from "./BagDrawer";
import { Icon, Mark } from "./Icons";

export function Product({ product: p }: { product: Candle }) {
  const [qty, setQty] = useState(1);
  const [view, setView] = useState(0);
  const { add, buyNow, catalog } = useBag();
  const router = useRouter();
  const shots = [p.image, p.cover, catalog[0].cover];
  return (
    <section className="shell detail">
      <div className="gallery">
        <div className="product-art" style={{ background: p.tint }}>
          <Image
            src={shots[view].src}
            alt={shots[view].alt}
            style={{ objectPosition: view === 1 ? "96% center" : "center" }}
            fill
            unoptimized
            priority
          />
        </div>
        <div className="thumbs">
          {shots.map((shot, i) => (
            <button
              key={shot.src}
              onClick={() => setView(i)}
              aria-pressed={view === i}
              aria-label={`Vista ${i + 1} de ${p.name}`}
            >
              <Image
                src={shot.src}
                alt=""
                width={72}
                height={72}
                style={{ objectPosition: i === 1 ? "96% center" : "center" }}
                unoptimized
              />
            </button>
          ))}
        </div>
      </div>
      <div className="info">
        <Link className="eyebrow" href="/#coleccion">
          <Mark slug={p.slug} size={34} />
          Signature · {p.family}
        </Link>
        <h1>{p.name}</h1>
        <p className="quote">{p.quote}</p>
        <p>
          <strong>{p.notes}</strong>
        </p>
        <p>{p.description}</p>
        {p.weightG && <p>Contenido neto de {p.weightG} g</p>}
        {p.available ? (
          <>
            <p className="price">{formatCOP(unitPrice(p))} COP</p>
            <div className="buy">
              <Quantity qty={qty} change={setQty} />
              <button className="btn" onClick={() => add(p.slug, qty)}>
                Añadir a la bolsa <Icon name="bag" size={19} />
              </button>
            </div>
            <button
              className="under"
              onClick={() => {
                buyNow(p.slug, qty);
                router.push("/checkout");
              }}
            >
              Comprar ahora <Icon name="right" size={16} />
            </button>
          </>
        ) : (
          <a className="btn" href={waLink(`Hola LUMINNI, ¿está disponible ${p.name}?`)}>
            Consultar disponibilidad <Icon name="right" />
          </a>
        )}
        <details>
          <summary>Envíos y garantía de aroma</summary>
          Envíos a Colombia sin costo desde {formatCOP(FREE_SHIPPING_THRESHOLD)}. Si el aroma no
          te enamora, tienes {GUARANTEE.days} días para devolver la vela sin encender.{" "}
          <Link href="/envios">Ver condiciones</Link>
        </details>
        <details>
          <summary>Cómo cuidar tu vela</summary>
          Usa una superficie estable y resistente al calor. Mantén la vela lejos de corrientes
          de aire, niños y mascotas. Apágala antes de salir de la habitación.
        </details>
      </div>
    </section>
  );
}
