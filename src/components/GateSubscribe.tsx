"use client";

import { useState, type FormEvent } from "react";

/**
 * Captura de correo en el muro de «próximamente».
 *
 * Distinto de <AccessForm>: esto no busca entrar al sitio, busca quedar
 * registrado para el 15% de lanzamiento. Van marcados con
 * source: "proximamente" en /api/subscribe para poder identificarlos
 * después — el envío del propio código de descuento no está automatizado
 * todavía, esto solo guarda el correo.
 */
export function GateSubscribe() {
  const [email, setEmail] = useState("");
  const [estado, setEstado] = useState<"listo" | "enviando" | "hecho" | "error">("listo");

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!email || estado === "enviando") return;

    setEstado("enviando");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "proximamente" }),
      });
      setEstado(res.ok ? "hecho" : "error");
    } catch {
      setEstado("error");
    }
  }

  if (estado === "hecho") {
    return <p className="gate-done">Listo. Te avisamos con tu 15% cuando abramos.</p>;
  }

  return (
    <form className="gate-form" onSubmit={enviar}>
      <label className="gate-label" htmlFor="gate-email">
        15% de descuento al abrir · deja tu correo
      </label>

      <div className="gate-row">
        <input
          id="gate-email"
          type="email"
          name="email"
          required
          value={email}
          autoComplete="email"
          placeholder="tu@correo.com"
          aria-describedby={estado === "error" ? "gate-subscribe-error" : undefined}
          aria-invalid={estado === "error"}
          onChange={(e) => {
            setEmail(e.target.value);
            if (estado === "error") setEstado("listo");
          }}
        />
        <button type="submit" disabled={!email || estado === "enviando"}>
          {estado === "enviando" ? "Enviando" : "Avisarme"}
        </button>
      </div>

      {estado === "error" && (
        <p className="gate-error" id="gate-subscribe-error" role="alert">
          Algo falló. Inténtalo de nuevo.
        </p>
      )}
    </form>
  );
}
