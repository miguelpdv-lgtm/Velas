import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/collections";
import { getCatalog } from "@/lib/catalog";
import { Headline, BackdropLetters } from "@/components/Headline";
import { Reveal } from "@/components/Motion";
import { Newsletter } from "@/components/Newsletter";

export const metadata: Metadata = {
  title: "Manifiesto",
  description:
    "Luminni es una casa que publica colecciones de objetos que pertenecen a otros mundos.",
  alternates: { canonical: "/manifiesto" },
};

const PRINCIPIOS = [
  {
    num: "01",
    title: "Una colección es un mundo",
    body: "No lanzamos productos, abrimos mundos. Cada colección tiene un lugar, una temporada y un reparto, decididos mucho antes de mezclar la primera fragancia.",
  },
  {
    num: "02",
    title: "Un producto es un personaje",
    body: "Cada objeto es alguien. Tiene nombre, carácter y una sola frase que explica por qué existe. La fragancia es la forma en que ese personaje se recuerda.",
  },
  {
    num: "03",
    title: "Un número lo vuelve real",
    body: "Todo lo que hacemos lleva su referencia de colección: HALLOWEEN · 01 / 04. El número convierte cuatro objetos en un conjunto, y un conjunto en algo que vale la pena completar.",
  },
  {
    num: "04",
    title: "Hecho a mano, en pocas unidades",
    body: "Cada vela se vierte a mano en Colombia, en lotes lo bastante pequeños como para que quien hizo la tuya pueda decirte qué día fue.",
  },
];

export default async function ManifiestoPage() {
  const collections = await getCatalog();

  return (
    <>
      <header className="shell page-head" data-theme="bone">
        <Reveal as="p" className="meta">
          La casa
        </Reveal>
        <Reveal as="span" mask delay={50}>
          <Headline as="h1" top="Objetos" em="de otros mundos." />
        </Reveal>
        <Reveal delay={110}>
          <p className="lede">
             Luminni es una casa que publica colecciones de objetos que pertenecen a
            otros mundos. La vela es el objeto físico. La colección es el
            universo. El producto es el personaje. La fragancia es parte de la
            historia.
          </p>
        </Reveal>
      </header>

      <section className="shell section" data-theme="bone">
        <div className="section-head">
          <p className="section-marker">
            <span>Cómo trabajamos</span>
            <i />
            <span>04 principios</span>
          </p>
          <span className="handwritten">sin prisa</span>
        </div>

        <div className="rows">
          {PRINCIPIOS.map((p, i) => (
            <Reveal key={p.num} delay={i * 50}>
              <div
                className="row"
                style={{
                  gridTemplateColumns:
                    "minmax(0, 3.5rem) minmax(0, 22ch) minmax(0, 1fr)",
                }}
              >
                <span className="meta meta-accent">{p.num}</span>
                <h2 className="display d-sm">{p.title}</h2>
                <p style={{ color: "var(--ink-dim)", lineHeight: 1.75 }}>
                  {p.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section
        className="newsletter"
        data-theme="bone"
        style={{ minHeight: "58vh" }}
      >
        <BackdropLetters />
        <div className="newsletter-inner">
          <Reveal as="p" className="meta">
            El archivo
          </Reveal>
          <Reveal as="span" mask delay={50}>
            <Headline
              top={`${collections.length} mundos`}
              em="y contando."
              size="d-md"
            />
          </Reveal>
          <Reveal as="p" delay={120}>
            Las colecciones abren y cierran. Lo que no se vende al final de una
            temporada no pasa a la siguiente: simplemente deja de existir, que
            es la forma honesta de tratar un mundo que ya terminó.
          </Reveal>
          <Reveal delay={170}>
            <Link href="/colecciones" className="cta">
              Ver el archivo <span className="arrow">&#8600;</span>
            </Link>
          </Reveal>
        </div>
      </section>

      <section className="shell section-tight" data-theme="bone">
        <p className="meta" style={{ textAlign: "center" }}>
          {BRAND.name} &middot; {BRAND.city}
        </p>
      </section>

      <Newsletter />
    </>
  );
}
