import { BRAND } from "@/lib/collections";
import { Headline } from "./Headline";
import { Reveal } from "./Motion";

/**
 * El único bloque claro del recorrido principal. Invertir la sección
 * a hueso corta el sitio en dos y hace que la colección que viene
 * después se sienta más oscura de lo que es.
 */
export function Manifesto() {
  return (
    <section className="manifesto shell" data-theme="bone" id="manifiesto" data-section="manifiesto">
      <p className="section-marker">
        <span>00</span>
        <i />
        <span>Manifiesto</span>
      </p>

      <div className="manifesto-copy">
        <Reveal as="p" className="meta">
          Una nota de la casa
        </Reveal>

        <Reveal as="span" mask delay={60}>
          <Headline top="Creamos objetos" em="de otros mundos." />
        </Reveal>

        <div className="manifesto-bottom">
          <Reveal as="p" delay={140}>
            {BRAND.manifesto[0]} {BRAND.manifesto[1]}
          </Reveal>
          <Reveal as="span" className="handwritten" delay={200}>
            quédate un rato
          </Reveal>
        </div>
      </div>
    </section>
  );
}
