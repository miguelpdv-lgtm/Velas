import type { Metadata } from "next";
import Image from "next/image";
import { BRAND } from "@/lib/collections";
import { AccessForm } from "@/components/AccessForm";
import { GateSubscribe } from "@/components/GateSubscribe";

export const metadata: Metadata = {
  title: "Próximamente",
  description: "Halloween 2026. Cuatro personajes. Cuatro fragancias.",
  // La puerta no se indexa: no hay nada detrás que un buscador deba ver
  // todavía, y una página de clave en los resultados no ayuda a nadie.
  robots: { index: false, follow: false },
};

const CUENTA = new Date("2026-10-31T00:00:00-05:00");

export default function Proximamente() {
  const dias = Math.max(
    0,
    Math.ceil((CUENTA.getTime() - Date.now()) / 86_400_000),
  );

  return (
    <main className="gate">
      <figure className="gate-hero">
        <Image
          src="/proximamente/hero.jpg"
          alt="Cuatro velas LUMINNI con sus etiquetas de Halloween 2026, cada una con un signo de interrogación en lugar de su decoración"
          width={3840}
          height={1646}
          priority
          sizes="(max-width: 900px) 100vw, 900px"
        />
      </figure>

      <div className="gate-inner">
        <p className="meta gate-marker">
          <i />
          Halloween 2026
        </p>

        <h1 className="wordmark gate-brand">{BRAND.name}</h1>
        <p className="gate-tagline">{BRAND.tagline}</p>

        <hr className="gate-rule" />

        <p className="gate-lede">
          Cuatro personajes. Cuatro fragancias. Una noche interminable.
        </p>

        <p className="gate-count">
          <span>{dias}</span> {dias === 1 ? "día" : "días"} para el 31 de octubre
        </p>

        <GateSubscribe />

        <hr className="gate-divider" />

        <AccessForm />
      </div>
    </main>
  );
}
