"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useBag } from "@/context/BagContext";
import { formatCOP } from "@/lib/money";
import { featuredMedia, findProduct, pad } from "@/lib/collections";
import { FREE_SHIPPING_THRESHOLD, lowestRate } from "@/lib/shipping";
import { GuaranteeLine } from "@/components/Guarantee";
import { Media } from "./Media";
import dynamic from "next/dynamic";

// La celebración de añadir al carrito (vuelo, escena del personaje y cinta)
// no hace falta para pintar la página: se descarga aparte y se precarga en
// cuanto el navegador queda libre, así el primer "añadir" sigue siendo
// instantáneo.
const loadFlight = () => import("./AddedFlight");
const loadScene = () => import("./CharacterScene");
const CharacterScene = dynamic(() => loadScene().then((m) => m.CharacterScene), { ssr: false });
const AddedNotice = dynamic(() => loadFlight().then((m) => m.AddedNotice), { ssr: false });

/** La bolsa es hueso: el único momento claro dentro de la navegación. */
export function BagDrawer() {
  const {
    lines,
    count,
    subtotal,
    isOpen,
    open,
    close,
    catalog,
    setQty,
    remove,
    celebration,
    dismissCelebration,
  } = useBag();
  const missing = FREE_SHIPPING_THRESHOLD - subtotal;

  const added = celebration
    ? findProduct(catalog, celebration.slug)?.product ?? null
    : null;

  useEffect(() => {
    const idle =
      window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 2500));
    idle(() => {
      loadFlight();
      loadScene();
    });
  }, []);

  // La vela vuela a la bolsa; al llegar se enciende la escena de su
  // personaje y, a media escena, la bolsa se abre con la cinta.
  // `landed` guarda qué vuelo ya abrió la bolsa, para enseñar la cinta solo
  // entonces; `scene`, qué escena está en pantalla.
  const [landed, setLanded] = useState<number | null>(null);
  const [scene, setScene] = useState<number | null>(null);
  useEffect(() => {
    if (!celebration || !added) return;
    let cancelled = false;
    let timer: number | undefined;
    const openBag = () => {
      if (cancelled) return;
      setLanded(celebration.token);
      open();
    };
    const land = () => {
      if (cancelled) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        openBag();
        return;
      }
      setScene(celebration.token);
      timer = window.setTimeout(openBag, 810);
    };
    if (celebration.origin) {
      const origin = celebration.origin;
      loadFlight()
        .then((m) => m.flyToBag(origin, added.tint))
        .then(land, land);
    } else {
      land();
    }
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celebration?.token]);

  // La cinta acompaña esa apertura nada más: al cerrar la bolsa se va.
  useEffect(() => {
    if (isOpen || landed === null) return;
    setLanded(null);
    dismissCelebration();
  }, [isOpen, landed, dismissCelebration]);

  return (
    <>
      {added && scene !== null && (
        <CharacterScene
          key={scene}
          product={added}
          token={scene}
          onDone={() => setScene(null)}
        />
      )}
      <div
        className="scrim"
        data-open={isOpen}
        onClick={close}
        aria-hidden="true"
      />
      <aside
        className="drawer"
        data-theme="bone"
        data-open={isOpen}
        aria-label="Tu colección"
        aria-hidden={!isOpen}
        // Cerrado, nada de dentro recibe el foco del teclado.
        inert={!isOpen}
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
          {isOpen && added && celebration && landed === celebration.token && (
            <AddedNotice key={celebration.token} product={added} />
          )}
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
                  data-just-added={
                    celebration?.slug === line.slug && landed === celebration?.token
                  }
                  style={{ ["--tint" as string]: line.product.tint }}
                >
                  <Link
                    href={`/objetos/${line.slug}`}
                    className="line-item-art"
                    onClick={close}
                  >
                    <Media
                      media={featuredMedia(line.product)}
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

            <GuaranteeLine />

            <Link href="/checkout" className="cta-solid" onClick={close}>
              Ir al checkout <span aria-hidden="true">&#8599;</span>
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
