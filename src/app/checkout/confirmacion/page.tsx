import type { Metadata } from "next";
import Link from "next/link";
import { ClearBagOnMount } from "@/components/ClearBagOnMount";
import { Headline } from "@/components/Headline";

export const metadata: Metadata = {
  title: "Pedido recibido",
  robots: { index: false, follow: false },
};

type Search = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Wompi devuelve al cliente aquí con ?id=<transaccion> (y, en el build
 * local sin configurar, ?demo=1). Aquí solo se *reporta* la transacción:
 * el pedido lo confirma el webhook firmado, nunca esta URL.
 */
export default async function ConfirmacionPage({ searchParams }: Search) {
  const params = await searchParams;
  const demo = params.demo === "1";
  const reference = typeof params.ref === "string" ? params.ref : undefined;
  const transactionId = typeof params.id === "string" ? params.id : undefined;

  return (
    <div data-theme="obsidian">
      <ClearBagOnMount />

      <header
        className="shell page-head"
        style={{ borderBottom: "none" }}
      >
        <p className="meta meta-accent">
          {demo ? "Pedido de prueba" : "Pedido recibido"}
        </p>
        <Headline as="h1" top="La historia" em="va en camino." />
        <p className="lede">
          Te enviamos un correo con el resumen del pedido y el número de guía en
          cuanto salga de nuestro taller.
        </p>
      </header>

      <section className="shell section-tight">
        <dl className="specs" style={{ maxWidth: "42rem" }}>
          {reference && (
            <div>
              <dt className="meta">Referencia</dt>
              <dd>{reference}</dd>
            </div>
          )}
          {transactionId && (
            <div>
              <dt className="meta">Transacción</dt>
              <dd>{transactionId}</dd>
            </div>
          )}
          <div>
            <dt className="meta">Estado</dt>
            <dd>
              {demo
                ? "Simulado — la pasarela aún no está configurada"
                : "Confirmando el pago con la pasarela"}
            </dd>
          </div>
        </dl>

        {demo && (
          <p className="notice" style={{ marginTop: "2rem", maxWidth: "42rem" }}>
            Este pedido no generó ningún cobro. Configura{" "}
            <code>NEXT_PUBLIC_WOMPI_PUBLIC_KEY</code> y{" "}
            <code>WOMPI_INTEGRITY_SECRET</code> para activar el pago real.
          </p>
        )}

        <div
          style={{
            display: "flex",
            gap: "2.5rem",
            marginTop: "3rem",
            flexWrap: "wrap",
          }}
        >
          <Link href="/colecciones" className="cta">
            Volver a las colecciones <span className="arrow">&#8600;</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
