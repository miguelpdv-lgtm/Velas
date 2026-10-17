"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useBag } from "@/context/BagContext";
import { featuredMedia, findProduct, pad } from "@/lib/collections";
import { formatCOP } from "@/lib/money";
import { trackPurchase } from "@/lib/tiktok";
import { Headline } from "./Headline";
import { Media } from "./Media";

type OrderLine = { slug: string; name: string; qty: number; total: number };

type OrderStatusResponse = {
  status: "pending" | "paid" | "shipped" | "shipment_error" | "declined";
  carrier: string | null;
  trackingNumber: string | null;
  trackUrl: string | null;
  eta?: string;
  lines?: OrderLine[];
  subtotal?: number;
  shippingCost?: number;
  shippingLabel?: string;
  total?: number;
};

const POLL_MS = 4000;
const MAX_ATTEMPTS = 15; // ~1 minute

type Screen = {
  eyebrow: string;
  top: string;
  em: string;
  lede: string;
  extra?: React.ReactNode;
  /** Si el pedido sigue en pie, avisa que los detalles se confirman por WhatsApp. */
  whatsapp?: boolean;
  backHref: string;
  backLabel: string;
};

/**
 * The whole result section of /checkout/confirmacion — headline included,
 * not just a status line — because "confirmado", "rechazado" y "todavía
 * procesando" need to read as genuinely different screens, not the same
 * page with a caption swapped out. Polls /api/orders/[reference] since
 * there's no push from the Bold webhook to the browser.
 */
export function PaymentResult({
  reference,
  transactionId,
}: {
  reference: string;
  transactionId?: string;
}) {
  const { catalog } = useBag();
  const [data, setData] = useState<OrderStatusResponse | null>(null);
  const [notFound, setNotFound] = useState(false);
  const attempts = useRef(0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      if (cancelled) return;
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(reference)}`);
        if (res.ok) {
          const next = (await res.json()) as OrderStatusResponse;
          if (cancelled) return;
          setData(next);
          if (next.status === "shipped" || next.status === "shipment_error" || next.status === "declined") {
            return; // estado final, deja de sondear
          }
        } else if (res.status === 404 && !cancelled) {
          setNotFound(true);
        }
      } catch {
        // red intermitente: se reintenta en el próximo tick
      }

      attempts.current += 1;
      if (attempts.current < MAX_ATTEMPTS && !cancelled) {
        timer = setTimeout(poll, POLL_MS);
      }
    }

    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [reference]);

  const status = data?.status ?? "pending";

  // El pago confirmado se cuenta en el TikTok Pixel una sola vez por pedido.
  const confirmed = status === "paid" || status === "shipped" || status === "shipment_error";
  useEffect(() => {
    if (!confirmed || !data?.lines?.length) return;
    trackPurchase(
      data.lines.map((l) => ({ slug: l.slug, name: l.name, qty: l.qty, unit: l.total / l.qty })),
      data.total ?? 0,
      reference,
    );
  }, [confirmed, data, reference]);

  let screen: Screen;

  if (notFound) {
    screen = {
      eyebrow: "No encontramos tu pedido",
      top: "Algo se",
      em: "perdió en el camino.",
      lede: "No pudimos ubicar este pedido con la referencia que llegó. Escríbenos por mensaje directo en Instagram o TikTok (@luminni.co) con este código y lo revisamos.",
      backHref: "/colecciones",
      backLabel: "Volver a las colecciones",
    };
  } else if (status === "declined") {
    screen = {
      eyebrow: "Pago rechazado",
      top: "El pago no",
      em: "se completó.",
      lede: "Tu banco o la pasarela rechazaron el cobro — no se generó ningún cargo. Puedes intentarlo de nuevo con otro medio de pago.",
      backHref: "/checkout",
      backLabel: "Intentar de nuevo",
    };
  } else if (status === "shipped" || status === "shipment_error" || status === "paid") {
    // El pago ya quedó confirmado en los tres casos — solo cambia si la
    // guía ya salió, está pendiente de generarse a mano, o aún no se genera.
    const lede =
      status === "shipped"
        ? "Tu pago quedó confirmado y ya generamos la guía de envío."
        : status === "shipment_error"
          ? "Tu pago quedó confirmado. Estamos generando tu guía de envío manualmente — te escribiremos con el número de seguimiento."
          : "Tu pago quedó confirmado. Te enviaremos el número de guía en cuanto salga de nuestro taller.";
    screen = {
      eyebrow: "Pedido confirmado",
      top: "La historia",
      em: "va en camino.",
      lede,
      whatsapp: true,
      extra:
        status === "shipped" ? (
          <>
            <p className="meta" style={{ marginTop: "1.5rem" }}>
              Enviado con {data?.carrier} &middot; guía {data?.trackingNumber}
            </p>
            {data?.trackUrl && (
              <a
                href={data.trackUrl}
                target="_blank"
                rel="noreferrer"
                className="cta"
                style={{ marginTop: "1rem", display: "inline-flex" }}
              >
                Rastrear pedido <span className="arrow">&#8599;</span>
              </a>
            )}
          </>
        ) : undefined,
      backHref: "/colecciones",
      backLabel: "Volver a las colecciones",
    };
  } else {
    // pending: todavía no sabemos si el pago se aprobó o no.
    screen = {
      eyebrow: "Confirmando tu pago",
      top: "Casi",
      em: "está listo.",
      lede: "Estamos confirmando el pago con la pasarela — no cierres esta ventana todavía.",
      whatsapp: true,
      backHref: "/colecciones",
      backLabel: "Volver a las colecciones",
    };
  }

  return (
    <>
      <header className="shell page-head" style={{ borderBottom: "none" }}>
        <p className="meta meta-accent">{screen.eyebrow}</p>
        <Headline as="h1" top={screen.top} em={screen.em} />
        <p className="lede">{screen.lede}</p>
        {screen.whatsapp && <WhatsAppNote />}
      </header>

      <section className="shell section-tight">
        <dl className="specs" style={{ maxWidth: "42rem" }}>
          <div>
            <dt className="meta">Referencia</dt>
            <dd>{reference}</dd>
          </div>
          {transactionId && (
            <div>
              <dt className="meta">Transacción</dt>
              <dd>{transactionId}</dd>
            </div>
          )}
        </dl>

        {data?.lines && data.lines.length > 0 && (
          <div style={{ marginTop: "2.5rem", maxWidth: "42rem" }}>
            <p className="meta meta-strong">Tu pedido</p>
            <ul style={{ marginTop: "1rem" }}>
              {data.lines.map((line) => {
                const found = findProduct(catalog, line.slug);
                return (
                  <li
                    key={line.slug}
                    className="line-item"
                    style={{ ["--tint" as string]: found?.product.tint }}
                  >
                    <span className="line-item-art">
                      {found && <Media media={featuredMedia(found.product)} sizes="62px" alt="" />}
                    </span>
                    <span>
                      {found && (
                        <span className="meta meta-accent">
                          {found.collection.name} &middot; {pad(found.product.index)}
                        </span>
                      )}
                      <span className="line-item-name">{line.name}</span>
                      <span
                        className="purchase-row"
                        style={{ marginTop: "0.7rem", display: "flex" }}
                      >
                        <span className="meta">Cantidad {pad(line.qty)}</span>
                        <span style={{ fontSize: "0.8125rem" }}>{formatCOP(line.total)}</span>
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="totals" style={{ marginTop: "1.5rem" }}>
              <div className="totals-row">
                <span>Subtotal</span>
                <span>{formatCOP(data.subtotal ?? 0)}</span>
              </div>
              <div className="totals-row">
                <span>
                  Envío
                  {data.shippingLabel && (
                    <span className="meta" style={{ display: "block", marginTop: "0.35rem" }}>
                      {data.shippingLabel}
                    </span>
                  )}
                </span>
                <span>
                  {data.shippingCost === 0 ? "Gratis" : formatCOP(data.shippingCost ?? 0)}
                </span>
              </div>
              <div className="totals-row grand">
                <span>Total</span>
                <span>{formatCOP(data.total ?? 0)}</span>
              </div>
            </div>
          </div>
        )}

        {screen.extra}

        <div style={{ display: "flex", gap: "2.5rem", marginTop: "3rem", flexWrap: "wrap" }}>
          <Link href={screen.backHref} className="cta">
            {screen.backLabel} <span className="arrow">&#8600;</span>
          </Link>
        </div>
      </section>
    </>
  );
}

/**
 * Va en todas las pantallas donde el pedido sigue en pie (confirmado o
 * todavía confirmándose): los detalles de la compra —entrega, horario,
 * cualquier duda— se cierran por WhatsApp, al número que dejó en el
 * checkout.
 */
export function WhatsAppNote() {
  return (
    <p className="whatsapp-note">
      Te escribiremos por <strong>WhatsApp</strong> al número que dejaste
      para confirmar los detalles de tu compra.
    </p>
  );
}
