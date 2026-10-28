import type { Metadata } from "next";
import { BRAND } from "@/lib/collections";
import { waLink } from "@/lib/contact";
import { Headline } from "@/components/Headline";
import { Reveal } from "@/components/Motion";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Pedidos, dudas y seguimiento por WhatsApp o por mensaje directo en Instagram o TikTok.",
  alternates: { canonical: "/contacto" },
};

/** No hay correo: la casa atiende por WhatsApp y por mensaje directo. */
const CANALES = [
  {
    label: "WhatsApp",
    value: BRAND.whatsappDisplay,
    href: waLink(),
    note: "La forma más rápida: dudas sobre aromas, pedidos, envíos y garantía.",
  },
  {
    label: "Instagram",
    value: BRAND.instagramHandle,
    href: BRAND.instagram,
    note: "Pedidos, dudas y seguimiento de envíos, por mensaje directo.",
  },
  {
    label: "TikTok",
    value: BRAND.tiktokHandle,
    href: BRAND.tiktok,
    note: "También respondemos por mensaje directo.",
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
            No tenemos correo de atención: escríbenos por WhatsApp o por
            mensaje directo en Instagram o TikTok. Respondemos de lunes a
            viernes, normalmente el mismo día.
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
