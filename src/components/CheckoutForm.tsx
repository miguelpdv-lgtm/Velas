"use client";

import { GuaranteeLine } from "@/components/Guarantee";
import Link from "next/link";
import Script from "next/script";
import { useMemo, useState, type FormEvent } from "react";
import { useBag } from "@/context/BagContext";
import { formatCOP } from "@/lib/money";
import { featuredMedia, pad } from "@/lib/collections";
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

const EMPTY = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  legalId: "",
  address: "",
  addressExtra: "",
  department: "",
  city: "",
  notes: "",
};

export function CheckoutForm() {
  const { lines, subtotal, ready, clear } = useBag();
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
            firstName: form.firstName,
            lastName: form.lastName,
            email: form.email,
            phone: form.phone,
            legalId: form.legalId,
          },
          shipping: {
            department: form.department,
            city: form.city,
            address: form.address,
            addressExtra: form.addressExtra,
            notes: form.notes,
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
        <p className="meta">Checkout</p>
        <Headline
          as="h1"
          size="d-md"
          top="Tu colección"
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
      <Script src={BOLD_SCRIPT_URL} onReady={() => setBoldReady(true)} />
      <p className="meta">Checkout</p>
      <Headline as="h1" size="d-md" top="Casi" em="es tuya." />

      <form className="checkout-grid" onSubmit={onSubmit}>
        <div>
          <h2 className="checkout-step"><span aria-hidden="true">1</span>Datos de contacto</h2>

          <div className="field-row">
            <div className="field">
              <label htmlFor="firstName">Nombre</label>
              <input
                id="firstName"
                placeholder="Tu nombre"
                required
                autoComplete="given-name"
                value={form.firstName}
                onChange={(e) => set("firstName", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="lastName">Apellido</label>
              <input
                id="lastName"
                placeholder="Tu apellido"
                required
                autoComplete="family-name"
                value={form.lastName}
                onChange={(e) => set("lastName", e.target.value)}
              />
            </div>
          </div>

          <div className="field-row">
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
            <div className="field">
              <label htmlFor="phone">Celular</label>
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
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="legalId">Cédula <span className="field-optional">(opcional)</span></label>
              <input
                id="legalId"
                inputMode="numeric"
                placeholder="Solo números"
                value={form.legalId}
                onChange={(e) => set("legalId", e.target.value)}
              />
            </div>
            <div aria-hidden="true" />
          </div>

          <h2 className="checkout-step"><span aria-hidden="true">2</span>Dirección de envío</h2>

          <div className="field-row">
            <div className="field">
              <label htmlFor="department">Departamento</label>
              <select
                id="department"
                required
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
              Apartamento, torre, indicaciones <span className="field-optional">(opcional)</span>
            </label>
            <input
              id="addressExtra"
              placeholder="Ej: Torre 2, apto 501"
              value={form.addressExtra}
              onChange={(e) => set("addressExtra", e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="notes">Nota para el pedido <span className="field-optional">(opcional)</span></label>
            <input
              id="notes"
              placeholder="Ej: es un regalo"
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
            />
          </div>
        </div>

        <aside className="summary">
          <p className="meta meta-strong">Tu colección</p>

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
                    <span className="meta">Cantidad {pad(line.qty)}</span>
                    <span style={{ fontSize: "0.8125rem" }}>
                      {formatCOP(line.lineTotal)}
                    </span>
                  </span>
                </span>
              </li>
            ))}
          </ul>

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
