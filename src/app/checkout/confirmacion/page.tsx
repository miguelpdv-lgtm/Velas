import type { Metadata } from "next";
import Link from "next/link";
import { ClearBagOnMount } from "@/components/ClearBagOnMount";
import { Headline } from "@/components/Headline";
import { BRAND } from "@/lib/collections";
import { PaymentResult } from "@/components/PaymentResult";

export const metadata: Metadata = {
  title: "Pedido recibido",
  robots: { index: false, follow: false },
};

type Search = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Bold redirige aquí tras el pago (y, en el build local sin configurar,
 * ?demo=1). El `?ref=` va embebido en la propia redirectionUrl firmada,
 * porque Bold no lo devuelve por su cuenta. Aquí solo se *reporta* la
 * transacción: el pedido lo confirma el webhook firmado, nunca esta URL.
 *
 * Confirmado, rechazado y "todavía procesando" son pantallas distintas —
 * ver PaymentResult, que decide cuál mostrar según el estado real del
 * pedido en la base de datos, no según lo que traiga la URL.
 */
export default async function ConfirmacionPage({ searchParams }: Search) {
  const params = await searchParams;
  const demo = params.demo === "1";
  const reference = typeof params.ref === "string" ? params.ref : undefined;
  const transactionId = typeof params.id === "string" ? params.id : undefined;

  if (demo) {
    return (
      <div data-theme="bone">
        <ClearBagOnMount />
        <header className="shell page-head" style={{ borderBottom: "none" }}>
          <p className="meta meta-accent">Pedido de prueba</p>
          <Headline as="h1" top="Compra de" em="prueba completada." />
          <p className="lede">Este pedido simulado no generó cobros ni envíos.</p>
          {reference && (
            <dl className="specs" style={{ maxWidth: "42rem", marginTop: "2rem" }}>
              <div>
                <dt className="meta">Referencia</dt>
                <dd>{reference}</dd>
              </div>
            </dl>
          )}
          <div style={{ display: "flex", gap: "2.5rem", marginTop: "3rem", flexWrap: "wrap" }}>
            <Link href="/colecciones" className="cta">
              Volver a la colección <span className="arrow">&#8600;</span>
            </Link>
          </div>
        </header>
      </div>
    );
  }

  if (!reference) {
    return (
      <div data-theme="bone">
        <ClearBagOnMount />
        <header className="shell page-head" style={{ borderBottom: "none" }}>
          <p className="meta meta-accent">Pedido recibido</p>
          <Headline as="h1" top="Algo se" em="perdió en el camino." />
          <p className="lede">
            No encontramos la referencia de tu pedido en el enlace. Si acabas
            de pagar, escríbenos por mensaje directo en{" "}
            <a href={BRAND.instagram} target="_blank" rel="noreferrer">
              Instagram
            </a>{" "}
            o{" "}
            <a href={BRAND.tiktok} target="_blank" rel="noreferrer">
              TikTok
            </a>
            .
          </p>
          <div style={{ display: "flex", gap: "2.5rem", marginTop: "3rem", flexWrap: "wrap" }}>
            <Link href="/colecciones" className="cta">
              Volver a la colección <span className="arrow">&#8600;</span>
            </Link>
          </div>
        </header>
      </div>
    );
  }

  return (
    <div data-theme="bone">
      <ClearBagOnMount />
      <PaymentResult reference={reference} transactionId={transactionId} />
    </div>
  );
}
