import Link from "next/link";
import Image from "next/image";
import { BRAND, collectionLabel } from "@/lib/collections";
import { waLink } from "@/lib/contact";
import { getCatalog } from "@/lib/catalog";

export async function Footer() {
  const collections = await getCatalog();

  return (
    <footer className="footer" data-theme="obsidian">
      <div className="footer-top">
        <div className="footer-brand">
          <Link
            href="/"
            className="wordmark footer-brand-link"
            style={{ fontSize: "1.8rem" }}
          >
            <Image
              src="/logo-mark.png"
              alt=""
              width={36}
              height={36}
              className="brand-mark"
            />
            {BRAND.name}
          </Link>
          <p>{BRAND.tagline}</p>
        </div>

        <div className="footer-links">
          <div className="footer-col">
            <h2>Explorar</h2>
            {collections.map((c) => (
              <Link key={c.slug} href={`/colecciones/${c.slug}`}>
                {collectionLabel(c)}
                {c.status === "upcoming" && " · Pronto"}
              </Link>
            ))}
            <Link href="/colecciones">Todas las colecciones</Link>
          </div>

          <div className="footer-col">
            <h2>La casa</h2>
            <Link href="/manifiesto">Manifiesto</Link>
            <Link href="/contacto">Contacto</Link>
            <Link href="/envios">Envíos y garantía</Link>
          </div>

          <div className="footer-col">
            <h2>Seguir</h2>
            <a href={waLink()} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
            <a href={BRAND.instagram} target="_blank" rel="noreferrer">
              Instagram
            </a>
            <a href={BRAND.tiktok} target="_blank" rel="noreferrer">
              TikTok
            </a>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span>&copy; {new Date().getFullYear()} Luminni</span>
        <span>Hecho a mano en Colombia</span>
        <span>Envíos a todo el país</span>
      </div>
    </footer>
  );
}
