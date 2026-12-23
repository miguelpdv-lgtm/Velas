import type { Metadata } from "next";
import { BRAND } from "@/lib/collections";
import { GUARANTEE } from "@/lib/contact";
import { DEPARTMENTS, FREE_SHIPPING_THRESHOLD, ZONES } from "@/lib/shipping";
import { formatCOP } from "@/lib/money";

export const metadata: Metadata = {
  title: "Envíos, pagos y garantía",
  description:
    "Tarifas de envío por zona en Colombia, medios de pago y garantía de aroma: si no te enamora, te devolvemos tu dinero.",
  alternates: { canonical: "/envios" },
};

const MEDIOS = [
  { label: "Tarjeta", note: "Crédito y débito · Visa, Mastercard, Amex, Diners" },
  { label: "PSE", note: "Débito desde tu banco" },
  { label: "Nequi", note: "Pago desde la app" },
  { label: "Daviplata", note: "Pago desde la app" },
];

/**
 * La política, tal cual la define la casa: garantía de aroma de
 * GUARANTEE.days días con la vela sin encender, y reposición si llega
 * dañada por el transporte.
 */
const DEVOLUCIONES = [
  {
    label: "Garantía de aroma",
    note: "Si al destapar tu vela el aroma no te enamora, te devolvemos tu dinero.",
  },
  {
    label: "Plazo",
    note: `Escríbenos por WhatsApp (${BRAND.whatsappDisplay}) dentro de los ${GUARANTEE.days} días siguientes a recibir tu pedido.`,
  },
  {
    label: "Condición",
    note: "La vela debe estar sin encender y en su frasco original. Nos la devuelves y te reembolsamos el valor de la vela.",
  },
  {
    label: "Si llega dañada",
    note: "Escríbenos apenas recibas el pedido, con fotos del paquete y de la vela, y gestionamos la devolución.",
  },
];

export default function EnviosPage() {
  return (
    <section className="shell page-head">
      <h1>Envíos, pagos y garantía</h1>
      <p>
        Enviamos con Servientrega a {DEPARTMENTS.length} departamentos de Colombia. El envío es
        gratis en compras desde {formatCOP(FREE_SHIPPING_THRESHOLD)}.
      </p>
      <h2>Tarifas por zona</h2>
      <p>
        Al valor del primer kilo se suman los kilos adicionales y el seguro. Verás el total al
        elegir el destino de tu pedido.
      </p>
      <dl>
        {Object.values(ZONES).map((zone) => (
          <div key={zone.id}>
            <dt>
              {zone.label} · {zone.eta}
            </dt>
            <dd>
              {formatCOP(zone.kiloInicial)} por el primer kilo y {formatCOP(zone.kiloAdicional)}{" "}
              por kilo adicional.
            </dd>
          </div>
        ))}
      </dl>
      <h2>Pagos con Bold</h2>
      <p>{MEDIOS.map((m) => m.note).join(". ")}.</p>
      <h2 id="garantia">Garantía y devoluciones</h2>
      <dl>
        {DEVOLUCIONES.map((d) => (
          <div key={d.label}>
            <dt>{d.label}</dt>
            <dd>{d.note}</dd>
          </div>
        ))}
      </dl>
      <a className="btn" href={`https://wa.me/${BRAND.whatsapp}`}>
        Escribir por WhatsApp
      </a>
    </section>
  );
}
