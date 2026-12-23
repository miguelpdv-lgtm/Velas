"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { useBag } from "@/context/BagContext";
import { pad } from "@/lib/collections";
import { Icon, Mark } from "./Icons";

export function Hero() {
  const { catalog } = useBag();
  const [index, setIndex] = useState(0);
  const start = useRef(0);
  const products = catalog[0].products;
  const slides = [products[1], products[0], ...products.slice(2)];
  const p = slides[index];
  function move(by: number) {
    setIndex((i) => (i + by + slides.length) % slides.length);
  }
  return (
    <section
      className="hero"
      aria-label="Aromas destacados"
      aria-roledescription="carrusel"
      data-section="Portada"
      style={{ backgroundColor: p.tint }}
      onTouchStart={(e) => (start.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - start.current;
        if (Math.abs(dx) > 65) move(dx < 0 ? 1 : -1);
      }}
    >
      {slides.map((s, i) => (
        <div
          className={`scene ${index === i ? "visible" : ""}`}
          key={s.slug}
          aria-hidden={index !== i}
        >
          <Image src={s.cover.src} alt={s.cover.alt} fill priority={i === 0} unoptimized />
        </div>
      ))}
      <div className="hero-text" aria-live="polite" aria-atomic="true">
        <div className="eyebrow">
          <Mark slug={p.slug} size={38} />
          Colección Signature
        </div>
        <h1 key={p.slug} className={p.name.length > 12 ? "long" : ""}>
          {p.name}
        </h1>
        <p className="quote">{p.quote}</p>
        <Link className="btn" href={`/objetos/${p.slug}`}>
          Explorar aroma <Icon name="right" size={21} />
        </Link>
      </div>
      <div className="controls">
        <button onClick={() => move(-1)} aria-label="Aroma anterior">
          <Icon name="left" size={19} />
        </button>
        <button onClick={() => move(1)} aria-label="Aroma siguiente">
          <Icon name="right" size={19} />
        </button>
        <span>{pad(index + 1)}</span>
        <div className="progress">
          <i style={{ width: `${(100 * (index + 1)) / slides.length}%` }} />
        </div>
        <span>{pad(slides.length)}</span>
      </div>
    </section>
  );
}
