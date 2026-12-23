"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useBag } from "@/context/BagContext";
import { BRAND } from "@/lib/collections";
import { Icon, Logo, Mark } from "./Icons";

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function Nav() {
  const { count, open, catalog } = useBag();
  const [panel, setPanel] = useState<"menu" | "search" | "collection">("menu");
  const [query, setQuery] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const products = catalog[0].products;
  const found = products.filter((p) =>
    normalize([p.name, p.family, p.notes].join(" ")).includes(normalize(query)),
  );
  const show = (next: typeof panel) => {
    setQuery("");
    setPanel(next);
    requestAnimationFrame(() => {
      dialog.current?.showModal();
      if (next === "search") dialog.current?.querySelector("input")?.focus();
    });
  };
  return (
    <header className="nav">
      <nav aria-label="Principal">
        <button className="mobile-menu" aria-label="Abrir menú" onClick={() => show("menu")}>
          <Icon name="menu" />
        </button>
        <button className="desktop" onClick={() => show("collection")}>
          Colección <Icon name="down" size={15} />
        </button>
        <Link className="desktop" href="/manifiesto">
          Nuestra esencia
        </Link>
      </nav>
      <Link href="/" aria-label="LUMINNI, inicio">
        <Image
          src={BRAND.favicon}
          alt=""
          width={42}
          height={42}
          className="nav-mark"
          priority
        />
        <Logo />
      </Link>
      <div className="tools">
        <button aria-label="Buscar aromas" onClick={() => show("search")}>
          <Icon name="search" />
        </button>
        <button onClick={open} aria-label={`Bolsa de compras, ${count} artículos`}>
          <Icon name="bag" />
          <span className="desktop">Bolsa ({count})</span>
          {count > 0 && <span className="mobile-count">{count}</span>}
        </button>
      </div>
      <dialog
        ref={dialog}
        aria-label={panel === "search" ? "Buscar aromas" : "Navegación"}
        className={panel === "search" ? "right-panel" : ""}
        onClick={(e) => {
          if (e.target === dialog.current || (e.target as Element).closest("a"))
            dialog.current?.close();
        }}
      >
        <div className="panel">
          <div className="panel-title">
            <h2>
              {panel === "search"
                ? "Buscar aromas"
                : panel === "menu"
                  ? "Menú"
                  : "Colección Signature"}
            </h2>
            <button aria-label="Cerrar" onClick={() => dialog.current?.close()}>
              <Icon name="close" />
            </button>
          </div>
          {panel === "search" ? (
            <input
              type="search"
              aria-label="Buscar por nombre o nota"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nombre, familia o nota olfativa"
            />
          ) : (
            <Link href="/#coleccion" className="line-link">
              Ver toda la colección <Icon name="right" />
            </Link>
          )}
          {found.map((p) => (
            <Link className="result" key={p.slug} href={`/objetos/${p.slug}`}>
              <Image width={72} height={72} src={p.image.src} alt="" unoptimized />
              <div>
                <h3>{p.name}</h3>
                <small>{p.notes}</small>
              </div>
              <Mark slug={p.slug} size={30} />
            </Link>
          ))}
          {!found.length && (
            <p>No encontramos ese aroma. Prueba con otra nota, como rosa o canela.</p>
          )}
          {panel === "menu" && (
            <>
              <Link className="line-link" href="/manifiesto">
                Nuestra esencia
              </Link>
              <Link className="line-link" href="/envios">
                Envíos y garantía
              </Link>
              <Link className="line-link" href="/contacto">
                Contacto
              </Link>
            </>
          )}
        </div>
      </dialog>
    </header>
  );
}
