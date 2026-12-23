import Link from "next/link";
import Image from "next/image";
import { BRAND } from "@/lib/collections";
import { waLink } from "@/lib/contact";
import { Newsletter } from "./Newsletter";

export function Footer() {
  return (
    <footer className="shell">
      <Link href="/" className="footer-signature" aria-label="LUMINNI, inicio">
        <Image
          src="/brand/logo-horizontal-claro.png"
          alt="LUMINNI · La forma del aroma."
          width={1600}
          height={420}
          unoptimized
        />
      </Link>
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
