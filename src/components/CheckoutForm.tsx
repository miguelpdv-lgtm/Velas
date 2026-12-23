"use client";

import { GuaranteeLine } from "@/components/Guarantee";
import Link from "next/link";
import Script from "next/script";
import { useMemo, useState, type FormEvent } from "react";
import { useBag } from "@/context/BagContext";
import { formatCOP } from "@/lib/money";
import { featuredMedia, pad } from "@/lib/collections";
import { unitPrice } from "@/lib/pricing";
import {
  DEPARTMENTS,
  FREE_SHIPPING_THRESHOLD,
  getDepartment,
  quoteShipping,
} from "@/lib/shipping";
import { Media } from "./Media";
import { Headline } from "./Headline";
import { trackEvent } from "@/lib/analytics";

const BOLD_SCRIPT_URL = "https://checkout.bold.co/library/boldPaymentButton.js";

type BoldCheckoutOptions = {
  orderId: string;
  currency: string;
  amount: string;
  apiKey: string;
  integritySignature: string;
  description: string;
  redirectionUrl: string;
};

declare global {
  interface Window {
    BoldCheckout?: new (options: BoldCheckoutOptions) => { open: () => void };
  }
}

type CheckoutResponse = {
  subtotal: number;
  shipping: number;
  total: number;
  session: {
    apiKey: string;
    orderId: string;
    amount: number;
    currency: string;
    integritySignature: string;
    redirectionUrl: string;
    sandbox: boolean;
  };
};

/** Lo mínimo para despachar: nada de cédula ni notas. */
const EMPTY = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  addressExtra: "",
  department: "",
  city: "",
};

/** "Ana María Pérez" → nombre "Ana", apellido "María Pérez". */
function splitName(full: string): { firstName: string; lastName: string } {
  const parts = full.trim().split(/\s+/);
  return { firstName: parts[0] ?? "", lastName: parts.slice(1).join(" ") };
}

export function CheckoutForm() {
  const { lines, subtotal, ready, clear, setQty, buyNow } = useBag();
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [boldReady, setBoldReady] = useState(false);

  const department = getDepartment(form.department);
  const totalQty = lines.reduce((sum, l) => sum + l.qty, 0);

  // Se cotiza en vivo, en la página, antes de que nadie se comprometa a pagar.
  const quote = useMemo(
    () => (form.department ? quoteShipping(form.department, subtotal, totalQty) : null),
    [form.department, subtotal, totalQty],
  );
  const total = subtotal + (quote?.cost ?? 0);
  // Las otras velas de la colección que aún no están en la bolsa.
  const others = (lines[0]?.collection.products ?? []).filter(
    (p) => p.available && !lines.some((l) => l.slug === p.slug),
  );

  function set<K extends keyof typeof EMPTY>(key: K, value: string) {
    setForm((f) => ({
      ...f,
      [key]: value,
      // Cambiar de departamento invalida la ciudad elegida.
      ...(key === "department" ? { city: "" } : null),
    }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending" || lines.length === 0) return;

    setStatus("sending");
    setError(null);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: lines.map((l) => ({ slug: l.slug, qty: l.qty })),
          customer: {
            ...splitName(form.fullName),
            email: form.email,
            phone: form.phone,
          },
          shipping: {
            department: form.department,
            city: form.city,
            address: form.address,
            addressExtra: form.addressExtra,
          },
        }),
      });

      if (!res.ok) {
        setStatus("error");
        setError("No pudimos preparar el pago. Inténtalo de nuevo.");
        return;
      }

      const data = (await res.json()) as CheckoutResponse;
      const { session } = data;
      trackEvent("Pago iniciado", { total: data.total, unidades: totalQty });

      if (session.sandbox) {
        // Todavía no hay llaves de la pasarela: el pedido llega hasta la
        // confirmación sin generar ningún cobro.
        clear();
        window.location.assign(
          `/checkout/confirmacion?demo=1&ref=${encodeURIComponent(session.orderId)}`,
        );
        return;
      }

      if (!boldReady || !window.BoldCheckout) {
        setStatus("error");
        setError("La pasarela de pago no cargó. Recarga la página.");
        return;
      }

      const checkout = new window.BoldCheckout({
        orderId: session.orderId,
        currency: session.currency,
        amount: String(session.amount),
        apiKey: session.apiKey,
        integritySignature: session.integritySignature,
        description: `Pedido Luminni ${session.orderId}`,
        redirectionUrl: session.redirectionUrl,
      });
      setStatus("idle");
      checkout.open();
    } catch {
      setStatus("error");
      setError("Revisa tu conexión e inténtalo de nuevo.");
    }
  }

  if (ready && lines.length === 0) {
    return (
      <div className="shell checkout" data-theme="bone">
        <p className="meta">Finalizar compra</p>
        <Headline
          as="h1"
          size="d-md"
          top="Tu bolsa"
          em="está vacía."
          className="reveal"
        />
        <div style={{ marginTop: "2.5rem" }}>
          <Link href="/colecciones" className="cta">
            Ver la colección <span className="arrow">&#8600;</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="shell checkout" data-theme="bone">
      {process.env.NEXT_PUBLIC_BOLD_API_KEY && <Script src={BOLD_SCRIPT_URL} onReady={() => setBoldReady(true)} />}
      <p className="meta">Finalizar compra</p>
      <Headline as="h1" size="d-md" top="Casi" em="es tuya." />

      <form className="checkout-grid" onSubmit={onSubmit}>
        <div>
          {/* En el celular el resumen queda abajo: aquí se ve qué se compra. */}
          <p className="checkout-mini">
            {lines.map((l) => `${l.product.name}${l.qty > 1 ? ` × ${l.qty}` : ""}`).join(" · ")}
            <strong>{formatCOP(subtotal)}</strong>
          </p>

          <h2 className="checkout-step"><span aria-hidden="true">1</span>Tus datos</h2>

          <div className="field">
            <label htmlFor="fullName">Nombre completo</label>
            <input
              id="fullName"
              required
              autoComplete="name"
              placeholder="Ej: Ana María Pérez"
              value={form.fullName}
              onChange={(e) => set("fullName", e.target.value)}
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="phone">Celular (WhatsApp)</label>
              <input
                id="phone"
                type="tel"
                required
                inputMode="tel"
                autoComplete="tel"
                placeholder="Ej: 300 123 4567"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="email">Correo electrónico</label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="tucorreo@ejemplo.com"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
              />
            </div>
          </div>

          <h2 className="checkout-step"><span aria-hidden="true">2</span>¿A dónde te la enviamos?</h2>

          <div className="field-row">
            <div className="field">
              <label htmlFor="department">Departamento</label>
              <select
                id="department"
                required
                autoComplete="address-level1"
                value={form.department}
                onChange={(e) => set("department", e.target.value)}
              >
                <option value="">Elige tu departamento</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="city">Ciudad</label>
              <select
                id="city"
                required
                disabled={!department}
                value={form.city}
                onChange={(e) => set("city", e.target.value)}
              >
                <option value="">{department ? "Elige tu ciudad" : "Primero elige el departamento"}</option>
                {(department?.cities ?? []).map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="address">Dirección</label>
            <input
              id="address"
              required
              autoComplete="street-address"
              placeholder="Ej: Calle 10 # 20 - 30"
              value={form.address}
              onChange={(e) => set("address", e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="addressExtra">
              Apartamento, torre, barrio <span className="field-optional">(opcional)</span>
            </label>
            <input
              id="addressExtra"
              placeholder="Ej: Torre 2, apto 501"
              value={form.addressExtra}
              onChange={(e) => set("addressExtra", e.target.value)}
            />
          </div>
        </div>

        <aside className="summary">
          <p className="meta meta-strong">Tu bolsa</p>

          <ul>
            {lines.map((line) => (
                <li
                  key={line.slug}
                  className="line-item"
                  style={{ ["--tint" as string]: line.product.tint }}
                >
                  <span
                    className="line-item-art"
                  >
                  <Media media={featuredMedia(line.product)} sizes="62px" alt="" />
                </span>
                <span>
                  <span className="meta meta-accent">
                    {line.collection.name} &middot; {pad(line.product.index)}
                  </span>
                  <span className="line-item-name">{line.product.name}</span>
                  <span
                    className="purchase-row"
                    style={{ marginTop: "0.7rem", display: "flex" }}
                  >
                    <span className="qty qty-sm">
                      <button
                        type="button"
                        onClick={() => setQty(line.slug, line.qty - 1)}
                        aria-label={line.qty > 1 ? "Quitar una" : "Eliminar"}
                      >
                        &minus;
                      </button>
                      <span aria-live="polite">{pad(line.qty)}</span>
                      <button
                        type="button"
                        onClick={() => setQty(line.slug, Math.min(6, line.qty + 1))}
                        disabled={line.qty >= 6}
                        aria-label="Añadir una"
                      >
                        +
                      </button>
                    </span>
                    <span style={{ fontSize: "0.8125rem" }}>
                      {formatCOP(line.lineTotal)}
                    </span>
                  </span>
                </span>
              </li>
            ))}
          </ul>

          {others.length > 0 && (
            <div className="upsell">
              <p className="meta">Suma otra vela &middot; envío gratis desde {formatCOP(FREE_SHIPPING_THRESHOLD)}</p>
              {others.map((p) => (
                <button type="button" key={p.slug} className="upsell-item" onClick={() => buyNow(p.slug)}>
                  <span>+ {p.name}</span>
                  <span>{formatCOP(unitPrice(p))}</span>
                </button>
              ))}
            </div>
          )}

          <div className="totals">
            <div className="totals-row">
              <span>Subtotal</span>
              <span>{formatCOP(subtotal)}</span>
            </div>
            <div className="totals-row">
              <span>
                Envío
                {quote && (
                  <span
                    className="meta"
                    style={{ display: "block", marginTop: "0.35rem" }}
                  >
                    {quote.zone.label} &middot; {quote.zone.eta}
                  </span>
                )}
              </span>
              <span>
                {!quote
                  ? "Elige departamento"
                  : quote.free
                    ? "Gratis"
                    : formatCOP(quote.cost)}
              </span>
            </div>
            <div className="totals-row grand">
              <span>Total</span>
              <span>{formatCOP(total)}</span>
            </div>
          </div>

          {quote && quote.missingForFree > 0 && (
            <p className="shipping-note">
              Te faltan {formatCOP(quote.missingForFree)} para envío gratis
              (desde {formatCOP(FREE_SHIPPING_THRESHOLD)}).
            </p>
          )}

          {!quote && (
            <p className="pay-hint">
              Elige tu departamento y ciudad para calcular el envío y pagar.
            </p>
          )}

          <button
            type="submit"
            className="cta-pay"
            disabled={status === "sending" || !quote}
          >
            {status === "sending" ? "Preparando" : "Continuar con Bold"}{" "}
            <span aria-hidden="true">&#8599;</span>
          </button>

          {error && (
            <p className="meta" style={{ color: "var(--accent)" }}>
              {error}
            </p>
          )}

          <GuaranteeLine />

          <p className="shipping-note">
            El pago se completa en Bold: tarjeta, PSE, Nequi o Daviplata.
            Luminni no almacena datos de tu tarjeta.
          </p>
        </aside>
      </form>
    </div>
  );
}
