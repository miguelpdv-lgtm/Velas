import Link from "next/link";
import { BRAND, collections, collectionLabel } from "@/lib/collections";

export function Footer() {
  return (
    <footer className="footer" data-theme="obsidian">
      <div className="footer-top">
        <div className="footer-brand">
          <Link href="/" className="wordmark" style={{ fontSize: "1.8rem" }}>
            {BRAND.name}
          </Link>
          <p>{BRAND.tagline}</p>
        </div>

        <div className="footer-links">
          <div className="footer-col">
            <h4>Explorar</h4>
            {collections.map((c) => (
              <Link key={c.slug} href={`/colecciones/${c.slug}`}>
                {collectionLabel(c)}
                {c.status === "upcoming" && " · Pronto"}
              </Link>
            ))}
            <Link href="/colecciones">Todas las colecciones</Link>
          </div>

          <div className="footer-col">
            <h4>La casa</h4>
            <Link href="/manifiesto">Manifiesto</Link>
            <Link href="/contacto">Contacto</Link>
            <Link href="/envios">Envíos y pagos</Link>
          </div>

          <div className="footer-col">
            <h4>Seguir</h4>
            <a href={BRAND.instagram} target="_blank" rel="noreferrer">
              Instagram
            </a>
            <a href={BRAND.tiktok} target="_blank" rel="noreferrer">
              TikTok
            </a>
            <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span>&copy; {new Date().getFullYear()} Mip Candles</span>
        <span>Hecho a mano en Colombia</span>
        <span>Envíos a todo el país</span>
      </div>
    </footer>
  );
}
