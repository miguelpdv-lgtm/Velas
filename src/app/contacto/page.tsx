import { BRAND } from "@/lib/collections";
import { waLink } from "@/lib/contact";
import { Icon } from "@/components/Icons";
export const metadata = { title: "Contacto" };
export default function Page() {
  return (
    <section className="shell page-head">
      <p className="meta">Contacto</p>
      <h1>Hablemos de aromas.</h1>
      <p>
        Te ayudamos a elegir una vela, consultar el estado de tu pedido o gestionar una
        devolución.
      </p>
      <a className="line-link" href={waLink()}>
        WhatsApp · {BRAND.whatsappDisplay}
        <Icon name="right" />
      </a>
      <a className="line-link" href={BRAND.instagram}>
        Instagram · {BRAND.instagramHandle}
        <Icon name="right" />
      </a>
      <a className="line-link" href={BRAND.tiktok}>
        TikTok · {BRAND.tiktokHandle}
        <Icon name="right" />
      </a>
    </section>
  );
}
