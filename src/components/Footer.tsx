import Link from "next/link";
import { BRAND } from "@/lib/collections";
import { waLink } from "@/lib/contact";
import { Logo } from "./Icons";
import { Newsletter } from "./Newsletter";

export function Footer() {
  return (
    <footer className="shell">
      <div>
        <Link href="/">
          <Logo />
        </Link>
        <p className="quote">La forma del aroma.</p>
      </div>
      <div>
        <strong>LUMINNI</strong>
        <Link href="/colecciones">Colección Signature</Link>
        <Link href="/manifiesto">Nuestra esencia</Link>
        <Link href="/envios">Envíos y garantía</Link>
      </div>
      <div>
        <Link href="/contacto">
          <strong>Contacto</strong>
        </Link>
        <a href={waLink()}>WhatsApp</a>
        <a href={BRAND.instagram}>Instagram</a>
        <a href={BRAND.tiktok}>TikTok</a>
      </div>
      <Newsletter />
      <small>© {new Date().getFullYear()} LUMINNI · Colombia</small>
    </footer>
  );
}
