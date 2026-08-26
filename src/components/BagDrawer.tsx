"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useBag } from "@/context/BagContext";
import { formatCOP } from "@/lib/money";
import { pad } from "@/lib/collections";
import { FREE_SHIPPING_THRESHOLD, lowestRate } from "@/lib/shipping";
import { Media } from "./Media";

/** La bolsa es hueso: el único momento claro dentro de la navegación. */
export function BagDrawer() {
  const {
    lines,
    count,
    subtotal,
    isOpen,
    close,
    setQty,
    remove,
    celebration,
    dismissCelebration,
  } = useBag();
  const missing = FREE_SHIPPING_THRESHOLD - subtotal;

  useEffect(() => {
    if (!celebration) return;
    const timeout = window.setTimeout(dismissCelebration, 3000);
    return () => window.clearTimeout(timeout);
  }, [celebration, dismissCelebration]);

  const celebrationKind = celebration
    ? getCelebrationKind(celebration.slug)
    : null;

  return (
    <>
      <div
        className="scrim"
        data-open={isOpen}
        onClick={close}
        aria-hidden="true"
      />
      {isOpen && celebrationKind && celebration && (
        <BagCelebration
          key={`${celebration.slug}-${celebration.token}`}
          kind={celebrationKind}
        />
      )}
      <aside
        className="drawer"
        data-theme="bone"
        data-open={isOpen}
        aria-label="Tu colección"
        aria-hidden={!isOpen}
      >
        <div className="drawer-head">
          <div>
            <p className="meta meta-accent">
              Tu selección &middot; {pad(count)}
            </p>
            <h2>La colección</h2>
          </div>
          <button type="button" className="drawer-close" onClick={close}>
            Cerrar <span aria-hidden="true">&times;</span>
          </button>
        </div>

        <div className="drawer-body">
          {lines.length === 0 ? (
            <div style={{ paddingBlock: "2rem" }}>
              <p className="empty-bag" style={{ marginBottom: "2rem" }}>
                Tu colección está esperando una historia.
              </p>
              <Link href="/colecciones" className="cta" onClick={close}>
                Ver la colección <span className="arrow">&#8600;</span>
              </Link>
            </div>
          ) : (
            <ul>
              {lines.map((line) => (
                <li
                  key={line.slug}
                  className="line-item"
                  style={{ ["--tint" as string]: line.product.tint }}
                >
                  <Link
                    href={`/objetos/${line.slug}`}
                    className="line-item-art"
                    onClick={close}
                  >
                    <Media
                      media={line.product.image}
                      sizes="62px"
                      alt={line.product.name}
                    />
                  </Link>
                  <div>
                    <p className="meta meta-accent">
                      {line.collection.name} &middot; {pad(line.product.index)} /{" "}
                      {pad(line.collection.products.length)}
                    </p>
                    <span className="line-item-name">{line.product.name}</span>
                    <div
                      className="purchase-row"
                      style={{ marginTop: "0.9rem", alignItems: "center" }}
                    >
                      <div className="qty">
                        <button
                          type="button"
                          onClick={() => setQty(line.slug, line.qty - 1)}
                          aria-label={`Quitar una unidad de ${line.product.name}`}
                        >
                          &minus;
                        </button>
                        <span>{pad(line.qty)}</span>
                        <button
                          type="button"
                          onClick={() => setQty(line.slug, line.qty + 1)}
                          disabled={line.qty >= 6}
                          aria-label={`Agregar una unidad de ${line.product.name}`}
                        >
                          +
                        </button>
                      </div>
                      <span style={{ fontSize: "0.8125rem" }}>
                        {formatCOP(line.lineTotal)}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="remove"
                      style={{ marginTop: "0.75rem" }}
                      onClick={() => remove(line.slug)}
                    >
                      Eliminar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {lines.length > 0 && (
          <div className="drawer-foot">
            <div className="totals">
              <div className="totals-row">
                <span>Subtotal</span>
                <span>{formatCOP(subtotal)}</span>
              </div>
              <div className="totals-row">
                <span>Envío</span>
                <span>
                  {missing <= 0 ? "Gratis" : `Desde ${formatCOP(lowestRate())}`}
                </span>
              </div>
              <div className="totals-row grand">
                <span>Total estimado</span>
                <span>{formatCOP(subtotal)}</span>
              </div>
            </div>

            {missing > 0 && (
              <p className="shipping-note">
                Te faltan {formatCOP(missing)} para envío gratis a todo
                Colombia.
              </p>
            )}

            <Link href="/checkout" className="cta-solid" onClick={close}>
              Continuar con Wompi <span aria-hidden="true">&#8599;</span>
            </Link>
            <p className="shipping-note" style={{ textAlign: "center" }}>
              El costo de envío se calcula antes de pagar &middot; valores en
              COP
            </p>
          </div>
        )}
      </aside>
    </>
  );
}

type CelebrationKind = "pumpkin" | "bride" | "strange" | "creature";

const CELEBRATION_CONFIG: Record<
  CelebrationKind,
  { color: string; secondary: string }
> = {
  pumpkin: { color: "#BB603B", secondary: "#5A3026" },
  bride: { color: "#4B72B8", secondary: "#26252B" },
  strange: { color: "#4E6675", secondary: "#A77827" },
  creature: { color: "#25231F", secondary: "#6F7A63" },
};

function getCelebrationKind(slug: string): CelebrationKind | null {
  if (slug === "pumpkin-king") return "pumpkin";
  if (slug === "the-lost-bride") return "bride";
  if (slug === "strange-man") return "strange";
  if (slug === "the-lonely-creature") return "creature";
  return null;
}

function BagCelebration({ kind }: { kind: CelebrationKind }) {
  const config = CELEBRATION_CONFIG[kind];
  const layout = [
    { left: 7, top: 20, scale: 1.1, delay: 0 },
    { left: 22, top: 74, scale: 0.72, delay: 120 },
    { left: 38, top: 34, scale: 0.8, delay: 60 },
    { left: 52, top: 82, scale: 1.05, delay: 180 },
    { left: 66, top: 25, scale: 0.7, delay: 100 },
    { left: 80, top: 66, scale: 1.15, delay: 40 },
    { left: 93, top: 18, scale: 0.82, delay: 220 },
    { left: 13, top: 52, scale: 0.65, delay: 260 },
    { left: 34, top: 91, scale: 0.72, delay: 160 },
    { left: 59, top: 49, scale: 0.65, delay: 300 },
    { left: 77, top: 91, scale: 0.8, delay: 100 },
    { left: 90, top: 46, scale: 0.68, delay: 240 },
    { left: 27, top: 25, scale: 0.55, delay: 340 },
    { left: 48, top: 18, scale: 0.62, delay: 280 },
    { left: 70, top: 52, scale: 0.56, delay: 380 },
    { left: 96, top: 78, scale: 0.58, delay: 320 },
  ];

  return (
    <div
      className={`fullscreen-celebration celebration-${kind}`}
      style={{
        ["--celebration-color" as string]: config.color,
        ["--celebration-secondary" as string]: config.secondary,
      }}
      aria-hidden="true"
    >
      <div className="celebration-art">
        {layout.map((icon, index) => (
          <svg
            key={index}
            className={`celebration-icon ${
              index % 2 === 0 ? "celebration-icon-primary" : "celebration-icon-secondary"
            }`}
            viewBox="-50 -50 100 100"
            style={{
              left: `${icon.left}%`,
              top: `${icon.top}%`,
              ["--icon-delay" as string]: `${icon.delay}ms`,
            }}
          >
            <g transform={`scale(${icon.scale})`}>
              <CelebrationIcon kind={kind} secondary={index % 2 === 1} />
            </g>
          </svg>
        ))}
      </div>
    </div>
  );
}

function CelebrationIcon({
  kind,
  secondary,
}: {
  kind: CelebrationKind;
  secondary: boolean;
}) {
  if (kind === "pumpkin") return secondary ? <BatIcon /> : <PumpkinIcon />;
  if (kind === "bride") return secondary ? <SkullIcon /> : <RoseIcon />;
  if (kind === "strange") return secondary ? <BeetlejuiceIcon /> : <BugIcon />;
  return secondary ? <ScissorsIcon /> : <HeartIcon />;
}

function PumpkinIcon() {
  return (
    <g fill="currentColor" stroke="currentColor" strokeWidth="2">
      <path d="M-30-12C-30-27-11-32 0-18 11-32 30-27 30-12 38 10 22 31 0 34-22 31-38 10-30-12Z" fillOpacity=".12" />
      <path d="M-2-20 1-32 8-32" fill="none" />
      <path d="M-18 0-9 4-18 10M18 0 9 4 18 10M-10 20Q0 26 10 20" fill="none" />
    </g>
  );
}

function BatIcon() {
  return (
    <path
      d="M-42-12-25-4-14-22-3-10Q0-18 3-10L14-22 25-4 42-12 31 17 13 10 0 29-13 10-31 17Z"
      fill="currentColor"
    />
  );
}

function RoseIcon() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <circle r="17" />
      <path d="M-13-2Q-3-18 10-8T13 6Q4 18-8 10T-13-2ZM-7-8Q2 1 8-6M0 17V45M0 30-14 23M0 35 14 27" />
    </g>
  );
}

function SkullIcon() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M-21-5C-21-24-10-35 0-35S21-24 21-5C21 7 15 13 10 17V29H-10V17C-15 13-21 7-21-5Z" />
      <circle cx="-8" cy="-7" r="5" fill="currentColor" />
      <circle cx="8" cy="-7" r="5" fill="currentColor" />
      <path d="M0-1-4 6H4ZM-9 20V29M-3 20V29M3 20V29M9 20V29" />
    </g>
  );
}

function BugIcon() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <ellipse cy="2" rx="13" ry="21" />
      <circle cy="-22" r="9" />
      <path d="M-13-4-30-14M-14 6-33 8M13-4 30-14M14 6 33 8M-9 22-19 35M9 22 19 35" />
      <path d="M-5-24h2M5-24h2" strokeLinecap="round" />
    </g>
  );
}

function BeetlejuiceIcon() {
  return (
    <g fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-35-30H35L18 30H-18Z" fill="#19161d" stroke="#E9E4DA" />
      <path d="M-27-25 27-25M-22-9 22-9M-17 8 17 8M-12 24 12 24" stroke="#19161d" />
      <path d="M-31-25 31-25M-26-9 26-9M-21 8 21 8M-16 24 16 24" stroke="#E9E4DA" />
      <path d="M0-39V-30M0 30V40M-40 0H-30M30 0H40" stroke="currentColor" />
    </g>
  );
}

function HeartIcon() {
  return (
    <path
      d="M0 36C-8 27-31 13-31-6-31-18-22-27-11-27-5-27-1-23 0-18 1-23 5-27 11-27 22-27 31-18 31-6 31 13 8 27 0 36Z"
      fill="currentColor"
    />
  );
}

function ScissorsIcon() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="2.5">
      <circle cx="-15" cy="-15" r="9" />
      <circle cx="-15" cy="15" r="9" />
      <path d="M-7-10 34-32M-7 10 34 32M-7-3 34 32M-7 3 34-32" />
    </g>
  );
}
