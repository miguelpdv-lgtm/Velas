"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "./Icons";

import { trackEvent } from "@/lib/analytics";

type State = "idle" | "sending" | "done" | "error";

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>("idle");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    setState("sending");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setState(res.ok ? "done" : "error");
      if (res.ok) {
        trackEvent("Suscripción", { pagina: window.location.pathname });
      }
    } catch {
      setState("error");
    }
  }

  return (
    <div className="newsletter">
      <h3>Cartas de LUMINNI</h3>
      <p>Recibe noticias de nuevos aromas y colecciones.</p>
      {state === "done" ? (
        <p role="status">Gracias por suscribirte.</p>
      ) : (
        <form onSubmit={onSubmit}>
          <input
            aria-label="Tu correo electrónico"
            placeholder="Tu correo electrónico"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit" aria-label="Suscribirme" disabled={state === "sending"}>
            <Icon name="right" />
          </button>
        </form>
      )}
      {state === "error" && (
        <p role="alert">No pudimos guardar tu correo. Inténtalo más tarde.</p>
      )}
    </div>
  );
}
