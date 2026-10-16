import type { Metadata } from "next";
import { BRAND } from "@/lib/collections";
import { Headline } from "@/components/Headline";
import { Reveal } from "@/components/Motion";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Pedidos, mayoristas, prensa y todo lo demás.",
  alternates: { canonical: "/contacto" },
};

const dominio = BRAND.email.split("@")[1];

const CANALES = [
  {
    label: "General",
    value: BRAND.email,
    href: `mailto:${BRAND.email}`,
    note: "Pedidos, cambios y seguimiento de envíos.",
  },
  {
    label: "Mayoristas",
    value: `mayoristas@${dominio}`,
    href: `mailto:mayoristas@${dominio}`,
    note: "Tiendas, hoteles y proyectos de ambientación.",
  },
  {
    label: "Prensa",
    value: `prensa@${dominio}`,
    href: `mailto:prensa@${dominio}`,
    note: "Imágenes en alta, muestras y colaboraciones.",
  },
  {
    label: "Instagram",
    value: "@luminni.co",
    href: BRAND.instagram,
    note: "Lo que estamos construyendo ahora mismo.",
  },
];

export default function ContactoPage() {
  return (
    <div data-theme="bone">
      <header className="shell page-head">
        <Reveal as="p" className="meta">
          Contacto
        </Reveal>
        <Reveal as="span" mask delay={50}>
          <Headline as="h1" top="Escríbele" em="a la casa." />
        </Reveal>
        <Reveal delay={110}>
          <p className="lede">
            Respondemos de lunes a viernes, normalmente el mismo día.{" "}
            {BRAND.city}.
          </p>
        </Reveal>
      </header>

      <section className="shell section">
        <div className="rows">
          {CANALES.map((canal, i) => (
            <Reveal key={canal.label} delay={i * 40}>
              <a
                href={canal.href}
                target={canal.href.startsWith("http") ? "_blank" : undefined}
                rel="noreferrer"
                className="row"
                style={{
                  gridTemplateColumns: "minmax(0, 10rem) minmax(0, 1fr) auto",
                  alignItems: "baseline",
                }}
              >
                <span className="meta">{canal.label}</span>
                <span>
                  <span className="display d-sm">{canal.value}</span>
                  <span
                    style={{
                      display: "block",
                      marginTop: "0.6rem",
                      color: "var(--ink-faint)",
                      fontSize: "0.8125rem",
                    }}
                  >
                    {canal.note}
                  </span>
                </span>
                <span className="meta meta-accent">&#8599;</span>
              </a>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}
