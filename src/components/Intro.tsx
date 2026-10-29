"use client";

import { useEffect, useRef, useState } from "react";
import { setScrollLock } from "@/lib/scrollLock";

/**
 * Entrada a LUMINNI: la L del logo se traza, el destello se enciende y la
 * cortina sube sobre la página.
 *
 * Una vez por sesión. El script en línea de abajo corre antes de pintar y
 * marca `html[data-intro="skip"]` si ya se vio en esta pestaña, si la
 * visita viene de un anuncio (utm_, ttclid, fbclid, gclid: quien llega
 * de un anuncio decide en segundos) o si la persona pidió menos movimiento, así que la cortina nunca parpadea encima
 * de una página que no la va a usar. Un clic o una tecla la saltan.
 *
 * La L y la estrella están redibujadas en vector sobre public/logo-mark.png
 * (mismo sistema de coordenadas, 1254 × 1254), para poder trazarlas.
 */

const SEEN_KEY = "luminni.intro.v1";

/** Corre en el <head> del layout, antes del primer pintado. */
export const INTRO_BOOT_SCRIPT = `try{if(sessionStorage.getItem("${SEEN_KEY}")||/[?&](utm_|ttclid|fbclid|gclid)/.test(location.search)||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.intro="skip"}catch(e){document.documentElement.dataset.intro="skip"}`;

const L_PATH =
  "M403 341H668V345C600 346 570 352 565 380V910C740 910 845 875 868 745L835 915H403V911C470 909 485 898 487 862V392C485 356 470 346 403 345Z";
const STAR_PATH =
  "M657 580C661 636 671 649 717 653C671 657 661 670 657 726C653 670 643 657 598 653C643 649 653 636 657 580Z";

export function Intro() {
  const [done, setDone] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  // Las animaciones son CSS (globals.css, «Entrada»): arrancan con el primer
  // pintado, sin esperar a React. Aquí solo se bloquea el scroll mientras
  // dura y se retira la cortina al terminar o al saltarla.
  useEffect(() => {
    if (document.documentElement.dataset.intro === "skip") {
      setDone(true);
      return;
    }

    const el = root.current!;
    let closed = false;
    setScrollLock("intro", true);

    const finish = () => {
      if (closed) return;
      closed = true;
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {
        /* sin almacenamiento: se verá otra vez, no pasa nada */
      }
      setScrollLock("intro", false);
      setDone(true);
    };

    // La cortina es la última animación. Si ya terminó antes de hidratar
    // (un teléfono lento), se cierra en el acto.
    const curtain = el
      .getAnimations()
      .find((a) => (a as CSSAnimation).animationName === "intro-curtain");
    if (!curtain || curtain.playState === "finished") finish();
    else curtain.finished.then(finish).catch(finish);

    // Saltar: un clic o una tecla cierran la entrada.
    window.addEventListener("keydown", finish, { once: true });
    el.addEventListener("click", finish, { once: true });

    return () => {
      window.removeEventListener("keydown", finish);
      setScrollLock("intro", false);
    };
  }, []);

  if (done) return null;

  return (
    <div ref={root} className="intro" aria-hidden="true">
      <div className="intro-mark">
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

          <path d={L_PATH} pathLength={1} className="intro-letter" />

          <circle
            cx="657"
            cy="653"
            r="120"
            fill="url(#intro-halo)"
            className="intro-origin intro-halo"
          />
          <g className="intro-origin intro-flare">
            <rect x="477" y="651" width="360" height="4" fill="url(#intro-ray-h)" />
            <rect x="655" y="503" width="4" height="300" fill="url(#intro-ray-v)" />
          </g>
          <g className="intro-origin intro-star-wrap">
            <path d={STAR_PATH} className="intro-star" />
          </g>
        </svg>
        <p className="intro-word">
          LUMINNI
        </p>
      </div>
    </div>
  );
}
