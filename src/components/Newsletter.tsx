"use client";

import { useState, type FormEvent } from "react";
import { BackdropLetters, Headline } from "./Headline";
import { Reveal } from "./Motion";
import { trackEvent } from "@/lib/analytics";
import { trackSubscribe } from "@/lib/tiktok";

type State = "idle" | "sending" | "done" | "error";

/**
 * El cierre de la página, y el único bloque en brasa. Las letras
 * gigantes de fondo son el remate de la identidad: la marca escrita
 * tan grande que ya no se lee, solo se reconoce.
 */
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
        trackSubscribe();
      }
    } catch {
      setState("error");
    }
  }

  return (
    <section className="newsletter" data-theme="ember" id="newsletter" data-section="newsletter">
      <BackdropLetters />

      <div className="newsletter-inner">
        <Reveal as="p" className="meta">
          Cartas desde el otro lado
        </Reveal>

        <Reveal as="span" mask delay={60}>
          <Headline top="Entra" em="en Luminni." />
        </Reveal>

        <Reveal as="p" delay={120}>
          Nuevas historias, colecciones limitadas y objetos de mundos aún por
          descubrir.
        </Reveal>

        <Reveal delay={170}>
          {state === "done" ? (
            <p className="narrative" style={{ paddingBlock: "0.75rem" }}>
              Ya estás dentro. La próxima historia te encontrará.
            </p>
          ) : (
            <form className="subscribe" onSubmit={onSubmit}>
              <label
                htmlFor="newsletter-email"
                style={{ position: "absolute", left: "-9999px" }}
              >
                Correo electrónico
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                placeholder="Tu correo electrónico"
                value={email}
                autoComplete="email"
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (state === "error") setState("idle");
                }}
              />
              <button type="submit" disabled={state === "sending"}>
                {state === "sending" ? "Enviando" : "Unirme"}{" "}
                <span aria-hidden="true">&#8599;</span>
              </button>
            </form>
          )}
        </Reveal>

        <small className="form-message" aria-live="polite">
          {state === "error" ? "Algo falló. Inténtalo de nuevo." : ""}
        </small>
      </div>
    </section>
  );
}
