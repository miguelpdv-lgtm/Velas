"use client";

import { useEffect, useRef, useState } from "react";
import { setScrollLock } from "@/lib/scrollLock";

/**
 * Entrada a LUMINNI: la L del logo se traza, el destello se enciende y la
 * cortina sube sobre la página.
 *
 * Una vez por sesión. El script en línea de abajo corre antes de pintar y
 * marca `html[data-intro="skip"]` si ya se vio en esta pestaña o si la
 * persona pidió menos movimiento, así que la cortina nunca parpadea encima
 * de una página que no la va a usar. Un clic o una tecla la saltan.
 *
 * La L y la estrella están redibujadas en vector sobre public/logo-mark.png
 * (mismo sistema de coordenadas, 1254 × 1254), para poder trazarlas.
 */

const SEEN_KEY = "luminni.intro.v1";

/** Corre en el <head> del layout, antes del primer pintado. */
export const INTRO_BOOT_SCRIPT = `try{if(sessionStorage.getItem("${SEEN_KEY}")||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.intro="skip"}catch(e){document.documentElement.dataset.intro="skip"}`;

const L_PATH =
  "M403 341H668V345C600 346 570 352 565 380V910C740 910 845 875 868 745L835 915H403V911C470 909 485 898 487 862V392C485 356 470 346 403 345Z";
const STAR_PATH =
  "M657 580C661 636 671 649 717 653C671 657 661 670 657 726C653 670 643 657 598 653C643 649 653 636 657 580Z";

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

export function Intro() {
  const [done, setDone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const letter = useRef<SVGPathElement>(null);
  const star = useRef<SVGGElement>(null);
  const flare = useRef<SVGGElement>(null);
  const halo = useRef<SVGCircleElement>(null);
  const word = useRef<HTMLParagraphElement>(null);
  const mark = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (document.documentElement.dataset.intro === "skip") {
      setDone(true);
      return;
    }

    const el = root.current!;
    const path = letter.current!;
    const length = path.getTotalLength();
    path.style.strokeDasharray = `${length}`;
    path.style.strokeDashoffset = `${length}`;

    setScrollLock("intro", true);
    const animations: Animation[] = [];
    const run = (target: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => {
      const a = target.animate(frames, { fill: "both", easing: EASE, ...options });
      animations.push(a);
      return a;
    };

    // 1. La L se escribe: primero el trazo, después la tinta lo llena.
    run(path, [{ strokeDashoffset: length }, { strokeDashoffset: 0 }], {
      duration: 1300,
      delay: 150,
      easing: "cubic-bezier(0.65, 0, 0.35, 1)",
    });
    run(path, [{ fillOpacity: 0 }, { fillOpacity: 1 }], { duration: 650, delay: 1050 });

    // 2. El destello: halo, cruz de luz y la estrella que gira un cuarto.
    run(halo.current!, [
      { opacity: 0, transform: "scale(0.2)" },
      { opacity: 0.9, transform: "scale(1)", offset: 0.35 },
      { opacity: 0.35, transform: "scale(1.5)" },
    ], { duration: 1500, delay: 1350 });
    run(flare.current!, [
      { opacity: 0, transform: "scale(0.1, 0.1)" },
      { opacity: 1, transform: "scale(1, 1)", offset: 0.3 },
      { opacity: 0, transform: "scale(1.6, 0.6)" },
    ], { duration: 1200, delay: 1400 });
    run(star.current!, [
      { opacity: 0, transform: "scale(0) rotate(-90deg)" },
      { opacity: 1, transform: "scale(1.35) rotate(0deg)", offset: 0.55 },
      { opacity: 1, transform: "scale(1) rotate(0deg)" },
    ], { duration: 900, delay: 1350 });

    // 3. La marca, en espaciado ancho que se cierra.
    run(word.current!, [
      { opacity: 0, letterSpacing: "0.9em", transform: "translateY(6px)" },
      { opacity: 1, letterSpacing: "0.42em", transform: "translateY(0)" },
    ], { duration: 1100, delay: 1650 });

    // 4. Salida: la marca se aleja y la cortina sube.
    const exitAt = 3000;
    run(mark.current!, [
      { opacity: 1, transform: "translateY(0) scale(1)" },
      { opacity: 0, transform: "translateY(-18px) scale(0.94)" },
    ], { duration: 600, delay: exitAt, easing: "cubic-bezier(0.7, 0, 0.84, 0)" });
    const curtain = run(el, [
      { clipPath: "inset(0 0 0 0)" },
      { clipPath: "inset(0 0 100% 0)" },
    ], { duration: 950, delay: exitAt + 280, easing: "cubic-bezier(0.76, 0, 0.24, 1)" });

    const finish = () => {
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {
        /* sin almacenamiento: se verá otra vez, no pasa nada */
      }
      setScrollLock("intro", false);
      setDone(true);
    };
    curtain.finished.then(finish).catch(() => {});

    // Saltar: adelanta todo al final de la salida.
    const skip = () => {
      animations.forEach((a) => a.finish());
    };
    window.addEventListener("keydown", skip, { once: true });
    el.addEventListener("click", skip, { once: true });

    return () => {
      window.removeEventListener("keydown", skip);
      animations.forEach((a) => a.cancel());
      setScrollLock("intro", false);
    };
  }, []);

  if (done) return null;

  return (
    <div ref={root} className="intro" aria-hidden="true">
      <div ref={mark} className="intro-mark">
        <svg viewBox="380 320 520 620" className="intro-svg">
          <defs>
            <radialGradient id="intro-halo">
              <stop offset="0" stopColor="#f6d9b8" stopOpacity="0.95" />
              <stop offset="0.35" stopColor="#bb603b" stopOpacity="0.45" />
              <stop offset="1" stopColor="#bb603b" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="intro-ray-h" x1="0" x2="1">
              <stop offset="0" stopColor="#f6d9b8" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fff4e6" stopOpacity="1" />
              <stop offset="1" stopColor="#f6d9b8" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="intro-ray-v" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#f6d9b8" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fff4e6" stopOpacity="1" />
              <stop offset="1" stopColor="#f6d9b8" stopOpacity="0" />
            </linearGradient>
          </defs>

          <path
            ref={letter}
            d={L_PATH}
            className="intro-letter"
            style={{ fillOpacity: 0 }}
          />

          <circle
            ref={halo}
            cx="657"
            cy="653"
            r="120"
            fill="url(#intro-halo)"
            className="intro-origin"
            style={{ opacity: 0 }}
          />
          <g ref={flare} className="intro-origin" style={{ opacity: 0 }}>
            <rect x="477" y="651" width="360" height="4" fill="url(#intro-ray-h)" />
            <rect x="655" y="503" width="4" height="300" fill="url(#intro-ray-v)" />
          </g>
          <g ref={star} className="intro-origin" style={{ opacity: 0 }}>
            <path d={STAR_PATH} className="intro-star" />
          </g>
        </svg>
        <p ref={word} className="intro-word" style={{ opacity: 0 }}>
          LUMINNI
        </p>
      </div>
    </div>
  );
}
