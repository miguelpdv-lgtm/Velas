"use client";

import { useEffect, useRef } from "react";
import type { Product } from "@/lib/collections";

/**
 * Lo que pasa al añadir una vela.
 *
 * 1. `flyToBag`: la foto del escenario se despega, viaja en arco hasta la
 *    bolsa de la navegación encogiéndose en un sello redondo y deja una
 *    estela de destellos del color del personaje. Al llegar, la bolsa
 *    late y el destello del logo se enciende sobre ella.
 * 2. `AddedNotice`: ya con la bolsa abierta, una cinta con el emblema del
 *    personaje —trazado en vivo— confirma qué entró a la colección.
 *
 * Todo con la Web Animations API, sobre elementos sueltos en <body>: así
 * la foto puede cruzar por encima de cualquier capa sin depender de dónde
 * está montado el componente. Con movimiento reducido no hay vuelo: la
 * bolsa se abre directo.
 */

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const STAR =
  "M50 0C52 38 62 48 100 50C62 52 52 62 50 100C48 62 38 52 0 50C38 48 48 38 50 0Z";

function starSvg(color: string, size: number): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", STAR);
  path.setAttribute("fill", color);
  svg.appendChild(path);
  return svg;
}

function layer(className: string, styles: Partial<CSSStyleDeclaration>) {
  const el = document.createElement("div");
  el.className = className;
  Object.assign(el.style, styles);
  document.body.appendChild(el);
  return el;
}

/** Devuelve una promesa que se cumple cuando la foto toca la bolsa. */
export function flyToBag(origin: HTMLElement, tint: string): Promise<void> {
  const bag = document.querySelector<HTMLElement>(".nav-bag");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!bag || reduced) return Promise.resolve();

  const from = origin.getBoundingClientRect();
  const to = bag.getBoundingClientRect();
  const img = origin.querySelector("img");
  if (!img || from.width === 0) return Promise.resolve();

  // La foto despega como una tarjeta de proporción fija, centrada en el
  // escenario: el escenario entero es demasiado grande para volar.
  const size = Math.min(from.width, from.height, 300);
  const startX = from.left + from.width / 2 - size / 2;
  const startY = from.top + from.height / 2 - size / 2;
  const endSize = 46;
  const endX = to.left + to.width / 2 - endSize / 2;
  const endY = to.top + to.height / 2 - endSize / 2;
  const scale = endSize / size;
  const dx = endX - startX - (size - endSize) / 2;
  const dy = endY - startY - (size - endSize) / 2;
  // El arco sube por encima del destino, nunca en línea recta.
  const lift = Math.min(220, Math.abs(dy) * 0.45 + 90);

  const card = layer("flight-card", {
    left: `${startX}px`,
    top: `${startY}px`,
    width: `${size}px`,
    height: `${size}px`,
    backgroundImage: `url("${img.currentSrc || img.src}")`,
    filter: getComputedStyle(img).filter,
    ["--tint" as string]: tint,
  } as Partial<CSSStyleDeclaration>);

  const point = (t: number) => ({
    x: dx * t,
    y: dy * t - lift * Math.sin(Math.PI * t),
  });

  const steps = [0, 0.18, 0.4, 0.62, 0.82, 1];
  const flight = card.animate(
    steps.map((t, i) => {
      const p = point(t);
      const s = i === 1 ? 1.04 : 1 + (scale - 1) * Math.pow(t, 1.4);
      return {
        offset: t,
        transform: `translate(${p.x}px, ${p.y}px) scale(${s}) rotate(${-8 * Math.sin(Math.PI * t)}deg)`,
        borderRadius: `${4 + 46 * Math.min(1, t * 1.6)}%`,
        opacity: t === 1 ? 0.0 : 1,
      };
    }),
    { duration: 1050, easing: "cubic-bezier(0.55, 0, 0.25, 1)", fill: "forwards" },
  );

  // Estela: destellos que quedan atrás a lo largo del arco.
  const centerX = startX + size / 2;
  const centerY = startY + size / 2;
  [0.3, 0.45, 0.58, 0.7, 0.8, 0.88].forEach((t, i) => {
    const p = point(t);
    const s = 8 + (i % 3) * 5;
    const spark = layer("flight-spark", {
      left: `${centerX + p.x - s / 2}px`,
      top: `${centerY + p.y - s / 2}px`,
    });
    spark.appendChild(starSvg(i % 2 ? "#fff4e6" : tint, s));
    spark
      .animate(
        [
          { opacity: 0, transform: "scale(0) rotate(0deg)" },
          { opacity: 1, transform: "scale(1.2) rotate(45deg)", offset: 0.3 },
          { opacity: 0, transform: `translateY(${10 + i * 2}px) scale(0.4) rotate(90deg)` },
        ],
        { duration: 700, delay: 1050 * t - 80, easing: EASE, fill: "both" },
      )
      .finished.then(() => spark.remove());
  });

  return flight.finished.then(() => {
    card.remove();
    arrive(bag, tint);
  });
}

function arrive(bag: HTMLElement, tint: string) {
  const r = bag.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;

  bag.animate(
    [
      { transform: "scale(1)" },
      { transform: "scale(1.16)", offset: 0.35 },
      { transform: "scale(0.97)", offset: 0.7 },
      { transform: "scale(1)" },
    ],
    { duration: 520, easing: EASE },
  );

  const ring = layer("flight-ring", {
    left: `${cx - 30}px`,
    top: `${cy - 30}px`,
    ["--tint" as string]: tint,
  } as Partial<CSSStyleDeclaration>);
  ring
    .animate(
      [
        { opacity: 0.9, transform: "scale(0.3)" },
        { opacity: 0, transform: "scale(1.9)" },
      ],
      { duration: 700, easing: EASE, fill: "both" },
    )
    .finished.then(() => ring.remove());

  const flash = layer("flight-spark", { left: `${cx - 18}px`, top: `${cy - 18}px` });
  flash.appendChild(starSvg("#fff4e6", 36));
  flash
    .animate(
      [
        { opacity: 0, transform: "scale(0) rotate(-90deg)" },
        { opacity: 1, transform: "scale(1.3) rotate(0deg)", offset: 0.45 },
        { opacity: 0, transform: "scale(0.6) rotate(45deg)" },
      ],
      { duration: 650, easing: EASE, fill: "both" },
    )
    .finished.then(() => flash.remove());
}

/* ------------------------------------------------------------------ */
/* La cinta dentro de la bolsa                                         */
/* ------------------------------------------------------------------ */

export function AddedNotice({ product }: { product: Product }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const anims: Animation[] = [];
    anims.push(
      el.animate(
        [
          { opacity: 0, transform: "translateY(-10px)", clipPath: "inset(0 100% 0 0)" },
          { opacity: 1, transform: "translateY(0)", clipPath: "inset(0 0 0 0)" },
        ],
        { duration: 650, delay: 200, easing: EASE, fill: "both" },
      ),
    );

    // El emblema se dibuja trazo a trazo.
    el.querySelectorAll<SVGGeometryElement>(".notice-emblem [data-draw]").forEach((shape, i) => {
      const len = shape.getTotalLength();
      shape.style.strokeDasharray = `${len}`;
      anims.push(
        shape.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], {
          duration: 900,
          delay: 450 + i * 120,
          easing: "cubic-bezier(0.65, 0, 0.35, 1)",
          fill: "both",
        }),
      );
    });

    const shine = el.querySelector(".notice-shine");
    if (shine) {
      anims.push(
        shine.animate(
          [{ transform: "translateX(-120%)" }, { transform: "translateX(320%)" }],
          { duration: 1200, delay: 700, easing: "cubic-bezier(0.45, 0, 0.2, 1)", fill: "both" },
        ),
      );
    }

    return () => anims.forEach((a) => a.cancel());
  }, []);

  return (
    <div
      ref={root}
      className="added-notice"
      style={{ ["--tint" as string]: product.tint }}
      role="status"
    >
      <span className="notice-shine" aria-hidden="true" />
      <svg className="notice-emblem" viewBox="-50 -50 100 100" aria-hidden="true">
        <Emblem slug={product.slug} />
      </svg>
      <span className="notice-text">
        <span className="meta">Se unió a tu colección</span>
        <span className="notice-name">{product.name}</span>
      </span>
    </div>
  );
}

/** El emblema de cada personaje, en trazo fino para poder dibujarlo. */
function Emblem({ slug }: { slug: string }) {
  const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

  if (slug === "pumpkin-king") {
    return (
      <g {...stroke}>
        <path data-draw d="M-30-10C-30-26-11-31 0-17 11-31 30-26 30-10 37 11 22 31 0 33-22 31-37 11-30-10Z" />
        <path data-draw d="M-2-19 1-32 9-33" />
        <path data-draw d="M-18 0-9 4-18 9M18 0 9 4 18 9M-11 19Q0 25 11 19" />
      </g>
    );
  }
  if (slug === "the-lost-bride") {
    return (
      <g {...stroke}>
        <path data-draw d="M0-28Q16-28 16-12T0 4Q-16 4-16-12T0-28Z" />
        <path data-draw d="M-8-14Q0-4 8-14M0-20Q6-14 0-8" />
        <path data-draw d="M0 4V40M0 18-14 10M0 26 13 19" />
      </g>
    );
  }
  if (slug === "the-lonely-creature") {
    return (
      <g {...stroke}>
        <circle data-draw cx="-18" cy="-14" r="10" />
        <circle data-draw cx="-18" cy="14" r="10" />
        <path data-draw d="M-9-9 34-30M-9 9 34 30M-9-2 34 30M-9 2 34-30" />
      </g>
    );
  }
  // strange-man
  return (
    <g {...stroke}>
      <path data-draw d="M-30-28H30L16 30H-16Z" />
      <path data-draw d="M-25-12H25M-21 4H21M-17 18H17" />
      <path data-draw d="M0-40V-32M-40 0H-34M40 0H34" />
    </g>
  );
}
