"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useBag } from "@/context/BagContext";
import { useScrolledPast } from "./Motion";
import { BRAND } from "@/lib/collections";
import { setScrollLock } from "@/lib/scrollLock";

const LINKS = [
  { href: "/colecciones", label: "Colecciones" },
  { href: "/manifiesto", label: "Manifiesto" },
];

export function Nav() {
  const pathname = usePathname();
  const scrolled = useScrolledPast(24);
  const [menuOpen, setMenuOpen] = useState(false);
  const { count, open, ready } = useBag();


  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    setScrollLock("menu", menuOpen);
  }, [menuOpen]);

  return (
    <>
      <header className="nav" data-scrolled={scrolled || menuOpen}>
        <div className="nav-inner">
          <Link
            href="/"
            className="wordmark nav-brand"
            aria-label={`${BRAND.name} — inicio`}
          >
            <Image
              src="/logo-mark.png"
              alt=""
              width={28}
              height={28}
              className="brand-mark"
              priority
            />
            {BRAND.name}
          </Link>

          <nav className="nav-links" aria-label="Principal">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="link-draw"
                data-active={pathname.startsWith(link.href)}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="nav-end">
            <button
              type="button"
              className="nav-toggle"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
               aria-controls="site-menu"
            >
              {menuOpen ? "Cerrar" : "Menú"}
            </button>
            <button
              type="button"
              className="nav-bag"
              onClick={open}
              aria-label="Abrir tu colección"
            >
              Bolsa
              <span className="count">{ready ? pad(count) : "00"}</span>
            </button>
          </div>
        </div>
      </header>

      <div
        className="menu"
        id="site-menu"
        data-open={menuOpen}
        aria-hidden={!menuOpen}
      >
        <div className="menu-links">
          {LINKS.map((link, i) => (
            <Link key={link.href} href={link.href} tabIndex={menuOpen ? 0 : -1}>
              <span className="idx">{pad(i + 1)}</span>
              {link.label}
            </Link>
          ))}
        </div>
        <p className="meta">{BRAND.tagline}</p>
      </div>
    </>
  );
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}
