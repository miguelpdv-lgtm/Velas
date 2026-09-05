"use client";

import { useState } from "react";

/**
 * Entrada de clave de la puerta.
 *
 * Al acertar se recarga la ruta que el visitante pidió originalmente: el
 * middleware reescribe sin cambiar la URL, así que basta con recargar y la
 * cookie ya deja pasar.
 */
export function AccessForm() {
  const [clave, setClave] = useState("");
  const [estado, setEstado] = useState<"listo" | "enviando" | "error">("listo");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!clave || estado === "enviando") return;

    setEstado("enviando");
    try {
      const res = await fetch("/api/acceso", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clave }),
      });
      if (res.ok) {
        window.location.reload();
        return;
      }
      setEstado("error");
    } catch {
      setEstado("error");
    }
  }

  return (
    <form className="gate-form" onSubmit={enviar}>
      <label className="gate-label" htmlFor="clave">
        ¿Tienes una clave?
      </label>

      <div className="gate-row">
        <input
          id="clave"
          type="password"
          name="clave"
          value={clave}
          autoComplete="current-password"
          placeholder="········"
          aria-describedby={estado === "error" ? "gate-error" : undefined}
          aria-invalid={estado === "error"}
          onChange={(e) => {
            setClave(e.target.value);
            if (estado === "error") setEstado("listo");
          }}
        />
        <button type="submit" disabled={!clave || estado === "enviando"}>
          {estado === "enviando" ? "Abriendo" : "Entrar"}
        </button>
      </div>

      {estado === "error" && (
        <p className="gate-error" id="gate-error" role="alert">
          Esa clave no abre. Revísala e inténtalo otra vez.
        </p>
      )}
    </form>
  );
}
