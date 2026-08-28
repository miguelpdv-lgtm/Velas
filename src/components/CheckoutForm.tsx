"use client";

import Link from "next/link";
import Script from "next/script";
import { useMemo, useState, type FormEvent } from "react";
import { useBag } from "@/context/BagContext";
import { formatCOP } from "@/lib/money";
import { pad } from "@/lib/collections";
import {
  DEPARTMENTS,
  FREE_SHIPPING_THRESHOLD,
  getDepartment,
  quoteShipping,
} from "@/lib/shipping";
import { Media } from "./Media";
import { Headline } from "./Headline";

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
  const [cityMenuOpen, setCityMenuOpen] = useState(false);

  const department = getDepartment(form.department);
  const totalQty = lines.reduce((sum, l) => sum + l.qty, 0);

  // El <datalist> nativo es poco confiable entre navegadores (Safari apenas
  // lo soporta) — este es el desplegable propio que lo reemplaza.
  const citySuggestions = useMemo(() => {
    const cities = department?.cities ?? [];
    const q = form.city.trim().toLowerCase();
    if (!q) return cities;
    return cities.filter((city) => city.toLowerCase().includes(q));
  }, [department, form.city]);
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
        description: `Pedido MP Candles ${session.orderId}`,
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
      <div className="shell checkout" data-theme="obsidian">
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
    <div className="shell checkout" data-theme="obsidian">
      <Script src={BOLD_SCRIPT_URL} onReady={() => setBoldReady(true)} />
      <p className="meta">Checkout</p>
      <Headline as="h1" size="d-md" top="Casi" em="es tuya." />

      <form className="checkout-grid" onSubmit={onSubmit}>
        <div>
          <p className="detail-label">Datos de contacto</p>

          <div className="field-row">
            <div className="field">
              <label htmlFor="firstName">Nombre</label>
              <input
                id="firstName"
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
                placeholder="300 000 0000"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
              />
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="legalId">Cédula</label>
              <input
                id="legalId"
                inputMode="numeric"
                value={form.legalId}
                onChange={(e) => set("legalId", e.target.value)}
              />
            </div>
            <div aria-hidden="true" />
          </div>

          <p className="detail-label" style={{ marginTop: "3rem" }}>
            Dirección de envío
          </p>

          <div className="field-row">
            <div className="field">
              <label htmlFor="department">Departamento</label>
              <select
                id="department"
                required
                value={form.department}
                onChange={(e) => set("department", e.target.value)}
              >
                <option value="">Selecciona</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field" style={{ position: "relative" }}>
              <label htmlFor="city">Ciudad</label>
              <input
                id="city"
                required
                autoComplete="address-level2"
                value={form.city}
                onChange={(e) => {
                  set("city", e.target.value);
                  setCityMenuOpen(true);
                }}
                onFocus={() => setCityMenuOpen(true)}
                onBlur={() => setTimeout(() => setCityMenuOpen(false), 120)}
              />
              {cityMenuOpen && citySuggestions.length > 0 && (
                <ul className="city-suggestions">
                  {citySuggestions.map((city) => (
                    <li key={city}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          set("city", city);
                          setCityMenuOpen(false);
                        }}
                      >
                        {city}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="field">
            <label htmlFor="address">Dirección</label>
            <input
              id="address"
              required
              autoComplete="street-address"
              placeholder="Calle 00 # 00 - 00"
              value={form.address}
              onChange={(e) => set("address", e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="addressExtra">
              Apartamento, torre, indicaciones
            </label>
            <input
              id="addressExtra"
              value={form.addressExtra}
              onChange={(e) => set("addressExtra", e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="notes">Nota para el pedido</label>
            <input
              id="notes"
              placeholder="Opcional"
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
                  <Media media={line.product.image} sizes="62px" alt="" />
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

          <button
            type="submit"
            className="cta-solid"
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

          <p className="shipping-note">
            El pago se completa en Bold: tarjeta, PSE, Nequi o Daviplata.
            MP Candles no almacena datos de tu tarjeta.
          </p>
        </aside>
      </form>
    </div>
  );
}
