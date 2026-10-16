import type { Metadata } from "next";
import { DEPARTMENTS, FREE_SHIPPING_THRESHOLD, ZONES } from "@/lib/shipping";
import { formatCOP } from "@/lib/money";
import { Headline } from "@/components/Headline";
import { Reveal } from "@/components/Motion";

export const metadata: Metadata = {
  title: "Envíos y pagos",
  description:
    "Tarifas de envío por zona en Colombia y medios de pago disponibles.",
  alternates: { canonical: "/envios" },
};

const MEDIOS = [
  { label: "Tarjeta", note: "Crédito y débito · Visa, Mastercard, Amex, Diners" },
  { label: "PSE", note: "Débito desde tu banco" },
  { label: "Nequi", note: "Pago desde la app" },
  { label: "Daviplata", note: "Pago desde la app" },
];

export default function EnviosPage() {
  return (
    <>
      <header className="shell page-head" data-theme="bone">
        <Reveal as="p" className="meta">
          Envíos y pagos
        </Reveal>
        <Reveal as="span" mask delay={50}>
          <Headline as="h1" top="Cómo llega" em="hasta tu casa." />
        </Reveal>
        <Reveal delay={110}>
          <p className="lede">
            Enviamos a todo Colombia con Servientrega. La tarifa se cobra por
            peso real y siempre la ves antes de pagar, nunca después. Envío
            gratis en pedidos sobre {formatCOP(FREE_SHIPPING_THRESHOLD)}.
          </p>
        </Reveal>
      </header>

      <section className="shell section" data-theme="bone">
        <div className="section-head">
          <p className="section-marker">
            <span>Tarifas</span>
            <i />
            <span>Por zona y peso</span>
          </p>
          <p className="meta">Primer kilo · kilo adicional, en COP</p>
        </div>

        <div className="rows">
          {Object.values(ZONES).map((zone, i) => (
            <Reveal key={zone.id} delay={i * 40}>
              <div
                className="row"
                style={{
                  gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr) auto",
                  alignItems: "baseline",
                }}
              >
                <span className="display d-sm">{zone.label}</span>
                <span className="meta">{zone.eta}</span>
                <span style={{ fontSize: "1.05rem" }}>
                  {formatCOP(zone.kiloInicial)}
                  <span className="meta" style={{ display: "block", marginTop: "0.35rem" }}>
                    + {formatCOP(zone.kiloAdicional)} / kg adicional
                  </span>
                </span>
              </div>
            </Reveal>
          ))}
        </div>

        <p className="shipping-note" style={{ marginTop: "2rem" }}>
          Las zonas de difícil acceso incluyen Amazonas, Guainía, Guaviare,
          Vaupés, Vichada, Chocó, Putumayo, Arauca y San Andrés.
        </p>
      </section>

      <section className="shell section" data-theme="bone">
        <div className="section-head">
          <p className="section-marker">
            <span>Medios de pago</span>
            <i />
            <span>Bold</span>
          </p>
          <span className="handwritten">seguro</span>
        </div>

        <div className="rows">
          {MEDIOS.map((medio, i) => (
            <Reveal key={medio.label} delay={i * 40}>
              <div
                className="row"
                style={{
                  gridTemplateColumns: "minmax(0, 12rem) minmax(0, 1fr)",
                  alignItems: "baseline",
                }}
              >
                <span className="display d-sm">{medio.label}</span>
                <span style={{ color: "var(--ink-dim)" }}>{medio.note}</span>
              </div>
            </Reveal>
          ))}
        </div>

        <p className="shipping-note" style={{ marginTop: "2rem" }}>
          El pago se procesa en la pasarela de Bold. Luminni nunca
          recibe ni almacena los datos de tu tarjeta.
        </p>
      </section>

      <section className="shell section-tight" data-theme="bone">
        <div className="section-head">
          <p className="section-marker">
            <span>Cobertura</span>
            <i />
            <span>{DEPARTMENTS.length} departamentos</span>
          </p>
        </div>
        <p className="lede" style={{ maxWidth: "none" }}>
          {DEPARTMENTS.map((d) => d.name).join(" · ")}
        </p>
      </section>
    </>
  );
}
