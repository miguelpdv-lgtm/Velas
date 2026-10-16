"use client";

import { useEffect, useMemo, useRef } from "react";
import type { Product } from "@/lib/collections";

/**
 * La escena de cada personaje cuando su vela entra a la colección.
 *
 * Se dibuja a pantalla completa, encima de la página y sin bloquearla
 * (pointer-events: none), justo cuando la foto aterriza en la bolsa. Cada
 * personaje tiene su propio cuadro, sacado de su historia y de la mesa en
 * la que se fotografió su vela:
 *
 *   Pumpkin King         la calabaza se talla sola, la corona se posa y la
 *                        cara se enciende como una vela; caen hojas de arce.
 *   The Lost Bride       un velo de tul cruza la pantalla, la rosa se dibuja
 *                        pétalo a pétalo y caen pétalos secos.
 *   The Lonely Creature  unas tijeras antiguas se abren y cortan dos veces;
 *                        suben brasas de la hoguera y caen hojas recortadas.
 *   Strange Man          entran las rayas blancas y negras torcidas, un
 *                        remolino gira y la sal marina destella.
 *
 * Todo con la Web Animations API; las partículas se reparten con una semilla
 * fija por vuelo para que cada escena sea igual de cuidada, no ruido. Con
 * movimiento reducido no se monta (lo decide BagDrawer).
 */

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const DRAW = "cubic-bezier(0.65, 0, 0.35, 1)";
export const SCENE_MS = 2900;

type Kind = "pumpkin" | "bride" | "creature" | "strange";

const KIND: Record<string, Kind> = {
  "pumpkin-king": "pumpkin",
  "the-lost-bride": "bride",
  "the-lonely-creature": "creature",
  "strange-man": "strange",
};

const PALETTE: Record<Kind, { wash: string; ink: string; glow: string }> = {
  pumpkin: { wash: "#2a120a", ink: "#E07A3A", glow: "#FFB866" },
  bride: { wash: "#141a26", ink: "#C9D6EE", glow: "#B77A85" },
  creature: { wash: "#111310", ink: "#B9C2AD", glow: "#E8763A" },
  strange: { wash: "#0e0d14", ink: "#E9E4DA", glow: "#A99BC9" },
};

/** Pseudoaleatorio con semilla: mismas partículas para el mismo vuelo. */
function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

type Particle = { x: number; delay: number; size: number; drift: number; spin: number; dur: number };

export function CharacterScene({
  product,
  token,
  onDone,
}: {
  product: Product;
  token: number;
  onDone: () => void;
}) {
  const kind = KIND[product.slug] ?? "pumpkin";
  const colors = PALETTE[kind];
  const root = useRef<HTMLDivElement>(null);

  const particles = useMemo<Particle[]>(() => {
    const r = rng(token);
    const count = kind === "strange" ? 26 : 18;
    return Array.from({ length: count }, () => ({
      x: r() * 100,
      delay: r() * 900,
      size: 0.6 + r() * 0.9,
      drift: (r() - 0.5) * 160,
      spin: (r() - 0.5) * 540,
      dur: 1700 + r() * 900,
    }));
  }, [kind, token]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const anims: Animation[] = [];
    const run = (target: Element | null, frames: Keyframe[], opts: KeyframeAnimationOptions) => {
      if (!target) return null;
      const a = target.animate(frames, { fill: "both", easing: EASE, ...opts });
      anims.push(a);
      return a;
    };
    const all = (sel: string) => Array.from(el.querySelectorAll<SVGGeometryElement>(sel));

    // Fondo y cita, comunes a todas las escenas.
    const wash = run(el.querySelector(".scene-wash"), [
      { opacity: 0 },
      { opacity: 1, offset: 0.12 },
      { opacity: 1, offset: 0.78 },
      { opacity: 0 },
    ], { duration: SCENE_MS, easing: "linear" });
    run(el.querySelector(".scene-quote"), [
      { opacity: 0, transform: "translateY(14px)", filter: "blur(6px)" },
      { opacity: 1, transform: "translateY(0)", filter: "blur(0)", offset: 0.3 },
      { opacity: 1, transform: "translateY(0)", filter: "blur(0)", offset: 0.8 },
      { opacity: 0, transform: "translateY(-8px)", filter: "blur(4px)" },
    ], { duration: SCENE_MS - 700, delay: 650, easing: "ease-out" });
    run(el.querySelector(".scene-art"), [
      { opacity: 1, transform: "scale(1)" },
      { opacity: 1, transform: "scale(1)", offset: 0.82 },
      { opacity: 0, transform: "scale(1.06)" },
    ], { duration: SCENE_MS, easing: "ease-in" });

    // Trazos: todo lo marcado con data-draw se dibuja en orden.
    all("[data-draw]").forEach((shape, i) => {
      const len = shape.getTotalLength();
      shape.style.strokeDasharray = `${len}`;
      run(shape, [{ strokeDashoffset: len }, { strokeDashoffset: 0 }], {
        duration: Number(shape.dataset.dur ?? 900),
        delay: Number(shape.dataset.delay ?? 150 + i * 90),
        easing: DRAW,
      });
    });

    // Partículas: caen (o suben, en las brasas) con deriva y giro propios.
    el.querySelectorAll<HTMLElement>(".scene-particle").forEach((p, i) => {
      const d = particles[i];
      const rising = p.dataset.rise === "1";
      const h = window.innerHeight;
      const from = rising ? h + 40 : -60;
      const to = rising ? h * 0.15 : h + 60;
      if (p.dataset.twinkle === "1") {
        run(p, [
          { opacity: 0, transform: "scale(0) rotate(0deg)" },
          { opacity: 1, transform: `scale(${d.size}) rotate(45deg)`, offset: 0.4 },
          { opacity: 0, transform: "scale(0) rotate(90deg)" },
        ], { duration: 900, delay: 500 + d.delay, easing: EASE });
        return;
      }
      run(p, [
        { opacity: 0, transform: `translate(0, ${from}px) rotate(0deg) scale(${d.size})` },
        { opacity: 1, offset: 0.12 },
        { opacity: rising ? 0.9 : 1, offset: 0.7 },
        {
          opacity: 0,
          transform: `translate(${d.drift}px, ${to}px) rotate(${d.spin}deg) scale(${d.size})`,
        },
      ], { duration: d.dur, delay: d.delay, easing: rising ? "ease-out" : "cubic-bezier(0.3, 0.1, 0.6, 1)" });
    });

    // Lo propio de cada personaje.
    if (kind === "pumpkin") {
      run(el.querySelector(".pk-crown"), [
        { opacity: 0, transform: "translateY(-60px)" },
        { opacity: 1, transform: "translateY(0)" },
      ], { duration: 700, delay: 1000 });
      run(el.querySelector(".pk-face"), [
        { opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { opacity: 0.72, offset: 0.35 },
        { opacity: 1, offset: 0.5 },
        { opacity: 0.82, offset: 0.7 },
        { opacity: 1 },
      ], { duration: 1500, delay: 1150, easing: "linear" });
      run(el.querySelector(".pk-glow"), [
        { opacity: 0, transform: "scale(0.6)" },
        { opacity: 0.9, transform: "scale(1)" },
      ], { duration: 900, delay: 1150 });
    }

    if (kind === "bride") {
      run(el.querySelector(".br-veil"), [
        { transform: "translateX(-120%) skewX(-8deg)", opacity: 0 },
        { transform: "translateX(-10%) skewX(-4deg)", opacity: 0.55, offset: 0.5 },
        { transform: "translateX(110%) skewX(0deg)", opacity: 0 },
      ], { duration: 2200, delay: 100, easing: "cubic-bezier(0.45, 0, 0.3, 1)" });
      run(el.querySelector(".br-bloom"), [
        { opacity: 0, transform: "scale(0.4)" },
        { opacity: 0.85, transform: "scale(1)" },
      ], { duration: 1200, delay: 900 });
    }

    if (kind === "creature") {
      // Dos cortes: las hojas se abren y se cierran sobre el pivote.
      const snip = (sel: string, sign: number) =>
        run(el.querySelector(sel), [
          { transform: "rotate(0deg)" },
          { transform: `rotate(${sign * 16}deg)`, offset: 0.2 },
          { transform: "rotate(0deg)", offset: 0.38 },
          { transform: `rotate(${sign * 16}deg)`, offset: 0.62 },
          { transform: "rotate(0deg)", offset: 0.8 },
          { transform: "rotate(0deg)" },
        ], { duration: 1300, delay: 950, easing: "cubic-bezier(0.5, 0, 0.2, 1)" });
      snip(".cr-blade-a", -1);
      snip(".cr-blade-b", 1);
      run(el.querySelector(".cr-flash"), [
        { opacity: 0, transform: "scale(0.2)" },
        { opacity: 1, transform: "scale(1)", offset: 0.3 },
        { opacity: 0, transform: "scale(1.6)" },
      ], { duration: 600, delay: 1220 });
    }

    if (kind === "strange") {
      run(el.querySelector(".st-stripes"), [
        { transform: "translateX(-100%) skewX(-12deg)", opacity: 0 },
        { transform: "translateX(0) skewX(-6deg)", opacity: 0.22, offset: 0.35 },
        { transform: "translateX(6%) skewX(4deg)", opacity: 0.22, offset: 0.7 },
        { transform: "translateX(100%) skewX(12deg)", opacity: 0 },
      ], { duration: SCENE_MS, easing: "cubic-bezier(0.45, 0, 0.3, 1)" });
      run(el.querySelector(".st-swirl"), [
        { transform: "rotate(-200deg) scale(0.6)" },
        { transform: "rotate(0deg) scale(1)" },
      ], { duration: 2000, delay: 150 });
    }

    wash?.finished.then(onDone).catch(() => {});
    return () => anims.forEach((a) => a.cancel());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div
      ref={root}
      className={`scene scene-${kind}`}
      aria-hidden="true"
      style={{
        ["--scene-wash" as string]: colors.wash,
        ["--scene-ink" as string]: colors.ink,
        ["--scene-glow" as string]: colors.glow,
      }}
    >
      <div className="scene-wash" />
      {kind === "bride" && <div className="br-veil" />}
      {kind === "strange" && <div className="st-stripes" />}

      {particles.map((p, i) => (
        <span
          key={i}
          className="scene-particle"
          data-rise={kind === "creature" && i % 3 !== 0 ? "1" : "0"}
          data-twinkle={kind === "strange" && i % 2 === 0 ? "1" : "0"}
          style={{
            left: `${p.x}%`,
            top: kind === "strange" && i % 2 === 0 ? `${10 + ((p.delay / 9) % 80)}%` : 0,
          }}
        >
          <Particle kind={kind} index={i} />
        </span>
      ))}

      <svg className="scene-art" viewBox="-200 -200 400 400">
        <Emblem kind={kind} />
      </svg>

      <p className="scene-quote">
        <span className="scene-name">{product.name}</span>
        {product.quote}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Los cuadros                                                         */
/* ------------------------------------------------------------------ */

const LINE = {
  fill: "none",
  stroke: "var(--scene-ink)",
  strokeWidth: 3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function Emblem({ kind }: { kind: Kind }) {
  if (kind === "pumpkin") {
    return (
      <g>
        <circle className="pk-glow scene-origin" r="150" fill="url(#scene-glow)" opacity="0" />
        <defs>
          <radialGradient id="scene-glow">
            <stop offset="0" stopColor="var(--scene-glow)" stopOpacity="0.55" />
            <stop offset="1" stopColor="var(--scene-glow)" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Tres gajos y el tallo */}
        <path {...LINE} data-draw data-dur="1000" d="M0-62C-34-74-104-66-112 2-120 74-60 108 0 98 60 108 120 74 112 2 104-66 34-74 0-62Z" />
        <path {...LINE} data-draw data-delay="350" d="M0-62C-30-40-38 60 0 98M0-62C30-40 38 60 0 98" />
        <path {...LINE} data-draw data-delay="500" d="M-4-64C-6-82 4-98 18-104" />
        {/* La cara, tallada: se enciende como una vela */}
        <g className="pk-face" opacity="0" fill="var(--scene-glow)">
          <path d="M-62-12-30-34-26-4Z" />
          <path d="M62-12 30-34 26-4Z" />
          <path d="M-8 6 0-10 8 6Z" />
          <path d="M-70 26-52 34-40 24-26 38-12 26 0 40 12 26 26 38 40 24 52 34 70 26 54 62 30 52 12 66 0 54-12 66-30 52-54 62Z" />
        </g>
        {/* La corona que no es corona */}
        <g className="pk-crown">
          <path {...LINE} stroke="var(--scene-glow)" d="M-40-112-28-150-12-122 0-158 12-122 28-150 40-112Z" />
        </g>
      </g>
    );
  }

  if (kind === "bride") {
    return (
      <g>
        <circle className="br-bloom scene-origin" r="120" fill="var(--scene-glow)" opacity="0" style={{ filter: "blur(40px)" }} />
        {/* La rosa, en espiral, pétalo a pétalo */}
        <path {...LINE} data-draw data-dur="1300" d="M0-10C10-14 14-2 6 4-4 10-16 2-12-10-8-24 12-28 22-16 34-2 26 20 6 26-18 32-38 14-34-10-30-38 2-52 28-42 54-30 56 4 44 26 28 52-14 58-38 42" />
        <path {...LINE} data-draw data-delay="600" d="M-46-22C-70-10-70 30-46 46M48-28C72-14 70 28 48 44" />
        {/* El tallo y sus hojas */}
        <path {...LINE} data-draw data-delay="800" d="M0 58C-4 100 4 130 -2 172" />
        <path {...LINE} data-draw data-delay="1000" d="M-2 108C-30 92-50 100-58 116-38 126-18 122-2 108ZM0 136C24 120 46 126 54 142 34 152 14 148 0 136Z" />
      </g>
    );
  }

  if (kind === "creature") {
    return (
      <g>
        <circle className="cr-flash scene-origin" r="30" fill="var(--scene-glow)" opacity="0" style={{ filter: "blur(6px)" }} />
        {/* Tijeras antiguas: cada hoja gira sobre el mismo pivote */}
        <g className="cr-blade-a scene-origin">
          <path {...LINE} data-draw data-dur="800" d="M-6-6 150-62C158-64 160-56 154-52L4 8" />
          <path {...LINE} data-draw data-delay="300" d="M-6 6C-30 22-46 42-60 52" />
          <circle {...LINE} data-draw data-delay="450" cx="-86" cy="66" r="30" />
        </g>
        <g className="cr-blade-b scene-origin">
          <path {...LINE} data-draw data-dur="800" data-delay="150" d="M-6 6 150 62C158 64 160 56 154 52L4-8" />
          <path {...LINE} data-draw data-delay="400" d="M-6-6C-30-22-46-42-60-52" />
          <circle {...LINE} data-draw data-delay="550" cx="-86" cy="-66" r="30" />
        </g>
        <circle r="6" fill="var(--scene-ink)" />
      </g>
    );
  }

  // Strange Man: un remolino que gira y el marco torcido de rayas
  return (
    <g>
      <g className="st-swirl scene-origin">
        <path {...LINE} data-draw data-dur="1500" d="M0 0C8-10 22-4 20 10 18 28-6 34-20 22-38 6-30-26-6-34 24-44 50-20 46 12 42 46 8 64-24 58-60 50-78 14-70-20-60-62-16-84 28-76 74-66 96-26 90 18" />
      </g>
      <path {...LINE} data-draw data-delay="500" data-dur="1100" d="M-120-110 120-122 104 118-110 106Z" />
      <path {...LINE} data-draw data-delay="800" d="M-118-70 118-80M-114-30 114-38M-112 12 110 4M-110 54 108 48" opacity="0.5" />
    </g>
  );
}

function Particle({ kind, index }: { kind: Kind; index: number }) {
  if (kind === "pumpkin") {
    // Hoja de arce
    return (
      <svg viewBox="-20 -20 40 40" width="34" height="34">
        <path
          d="M0-18 4-8 12-12 9-2 18 0 8 6 11 14 2 10 1 18-1 18-2 10-11 14-8 6-18 0-9-2-12-12-4-8Z"
          fill={index % 2 ? "#B5552B" : "#D9893E"}
        />
      </svg>
    );
  }
  if (kind === "bride") {
    // Pétalo de rosa seca
    return (
      <svg viewBox="-12 -16 24 32" width="22" height="28">
        <path d="M0-14C10-10 12 6 0 14-12 6-10-10 0-14Z" fill={index % 3 ? "#B77A85" : "#8E4F5A"} opacity="0.9" />
      </svg>
    );
  }
  if (kind === "creature") {
    // Brasa que sube, u hoja de eucalipto recortada que cae
    return index % 3 === 0 ? (
      <svg viewBox="-12 -20 24 40" width="20" height="34">
        <path d="M0-18C8-8 8 8 0 18-8 8-8-8 0-18Z" fill="#7F8C72" />
      </svg>
    ) : (
      <svg viewBox="-6 -6 12 12" width="10" height="10">
        <circle r="4" fill="#F09A4A" style={{ filter: "drop-shadow(0 0 4px #E8763A)" }} />
      </svg>
    );
  }
  // Strange Man: cristal de sal que destella, o raya que cae
  return index % 2 === 0 ? (
    <svg viewBox="-10 -10 20 20" width="18" height="18">
      <path d="M0-9 2-2 9 0 2 2 0 9-2 2-9 0-2-2Z" fill="#F4F1EA" />
    </svg>
  ) : (
    <svg viewBox="0 0 30 8" width="38" height="10">
      <rect width="30" height="8" fill={index % 4 === 1 ? "#E9E4DA" : "#1a1a1a"} stroke="#E9E4DA" strokeWidth="0.6" />
    </svg>
  );
}
