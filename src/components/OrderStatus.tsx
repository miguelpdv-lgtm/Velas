"use client";

import { useEffect, useRef, useState } from "react";

type OrderStatusResponse = {
  status: "pending" | "paid" | "shipped" | "shipment_error";
  carrier: string | null;
  trackingNumber: string | null;
  trackUrl: string | null;
  eta?: string;
};

const POLL_MS = 4000;
const MAX_ATTEMPTS = 15; // ~1 minute

/**
 * Polls the order's status after checkout so the tracking link shows up as
 * soon as the webhook has booked the shipment — there's no push from Envia,
 * so this is the only way the confirmation page finds out.
 */
export function OrderStatus({ reference }: { reference: string }) {
  const [data, setData] = useState<OrderStatusResponse | null>(null);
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
          if (!cancelled) setData(next);
          if (next.status === "shipped" || next.status === "shipment_error") return;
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

  if (!data || data.status === "pending" || data.status === "paid") {
    return (
      <p className="meta" style={{ marginTop: "1.5rem" }}>
        Preparando tu guía de envío — te avisaremos por correo en cuanto
        salga del taller.
      </p>
    );
  }

  if (data.status === "shipment_error") {
    return (
      <p className="meta" style={{ marginTop: "1.5rem" }}>
        Tu pago fue confirmado. Estamos generando tu guía manualmente, te
        escribiremos con el número de seguimiento.
      </p>
    );
  }

  return (
    <div style={{ marginTop: "1.5rem" }}>
      <p className="meta">
        Enviado con {data.carrier} &middot; guía {data.trackingNumber}
      </p>
      {data.trackUrl && (
        <a href={data.trackUrl} target="_blank" rel="noreferrer" className="cta">
          Rastrear pedido <span className="arrow">&#8599;</span>
        </a>
      )}
    </div>
  );
}
