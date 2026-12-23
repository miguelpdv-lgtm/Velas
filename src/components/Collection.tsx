"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useBag } from "@/context/BagContext";
import { formatCOP } from "@/lib/money";
import { unitPrice } from "@/lib/pricing";
import { Icon, Mark } from "./Icons";

export function Collection({ page = false }: { page?: boolean }) {
  const { catalog, add } = useBag();
  const [family, setFamily] = useState("");
  const products = catalog[0].products;
  const Title = page ? "h1" : "h2";
  return (
    <section id="coleccion" className="shell collection" data-section="Signature">
      <div className="collection-head">
        <Title>Colección Signature</Title>
        <div className="filters" role="group" aria-label="Familia olfativa">
          <button aria-pressed={!family} onClick={() => setFamily("")}>
            Todos
          </button>
          {products.map((p) => (
            <button
              key={p.slug}
              aria-pressed={family === p.family}
              onClick={() => setFamily(family === p.family ? "" : p.family)}
            >
              <Mark slug={p.slug} />
              {p.family}
            </button>
          ))}
        </div>
      </div>
      <div className="products" aria-live="polite">
        {products
          .filter((p) => !family || family === p.family)
          .map((p) => (
            <article key={p.slug}>
              <Link href={`/objetos/${p.slug}`}>
                <div className="product-art" style={{ background: p.tint }}>
                  <Image src={p.image.src} alt={p.image.alt} fill unoptimized />
                </div>
                <h3>{p.name}</h3>
                <p>{p.notes}</p>
                <span>
                  {p.available ? formatCOP(unitPrice(p)) : "Consultar disponibilidad"}
                </span>
              </Link>
              {p.available && (
                <button
                  className="quick-add"
                  aria-label={`Añadir ${p.name} a la bolsa`}
                  onClick={() => add(p.slug)}
                >
                  <Icon name="plus" size={19} />
                </button>
              )}
            </article>
          ))}
      </div>
    </section>
  );
}
