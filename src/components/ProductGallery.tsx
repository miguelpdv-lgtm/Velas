"use client";

import { useState } from "react";
import { Media } from "@/components/Media";
import type { Media as MediaType } from "@/lib/collections";

/**
 * El escenario de la página de producto.
 *
 * Con una sola fotografía es exactamente lo que había antes: la foto a
 * sangre y nada más. Con varias aparecen las miniaturas sobre la propia
 * imagen —a la derecha en escritorio, centradas abajo en móvil— y la foto
 * grande cambia al elegir. Las vistas no se apilan debajo: son opciones de
 * la misma imagen, no una tira de fotos que alarga la página.
 *
 * La miniatura activa se queda en la lista en vez de desaparecer, para que
 * el orden no se mueva bajo el dedo al cambiar de vista.
 */
export function ProductGallery({
  shots,
  alt,
  initial = 0,
}: {
  /** La principal primero; el resto, las demás vistas. */
  shots: MediaType[];
  alt: string;
  /** La vista con la que abre (la portada de la vela), no siempre la primera. */
  initial?: number;
}) {
  const [activa, setActiva] = useState(initial < shots.length ? initial : 0);
  const media = shots[activa] ?? shots[0];

  // Una foto que se enseña entera necesita un escenario más alto: si no,
  // queda diminuta en medio de una franja apaisada. Las que se recortan
  // conservan la franja de siempre.
  const entera = media.stageFit === "contain";

  return (
    <div className={entera ? "product-stage stage-entera" : "product-stage"}>
      {/* La `key` remonta la imagen al cambiar: es lo que dispara el
          fundido, en vez de un corte seco. */}
      <div className="stage-frame" key={media.src}>
        <Media
          media={media}
          sizes="100vw"
          priority={activa === initial}
          alt={alt}
          fit={media.stageFit}
        />
      </div>

      {shots.length > 1 && (
        <div className="stage-picker" role="group" aria-label="Vistas del objeto">
          {shots.map((shot, i) => (
            <button
              key={shot.src}
              type="button"
              className="stage-thumb"
              aria-label={`Vista ${i + 1} de ${shots.length}`}
              aria-current={i === activa}
              onClick={() => setActiva(i)}
            >
              {/* Recorta, como todo hueco de proporción fija. */}
              <Media media={shot} sizes="88px" alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
