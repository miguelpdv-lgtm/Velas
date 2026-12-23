import Image from "next/image";
import Link from "next/link";
import { Hero } from "@/components/Hero";
import { Collection } from "@/components/Collection";
import { Icon } from "@/components/Icons";
import { waLink } from "@/lib/contact";

const services = [
  { icon: "envios", label: "Envíos a toda Colombia", href: "/envios" },
  { icon: "garantia", label: "Garantía de aroma", href: "/envios#garantia" },
  {
    icon: "pedir",
    label: "Pide por WhatsApp",
    href: waLink("Hola LUMINNI, quiero hacer un pedido de la colección Signature."),
  },
];

export default function Home() {
  return (
    <>
      <Hero />
      <Collection />
      <section className="split" data-section="Esencia">
        <Image
          src="/signature/coleccion.webp"
          alt="Las cuatro velas Signature sobre piedra clara"
          width={1448}
          height={1086}
          unoptimized
        />
        <div>
          <p className="meta">Nuestra esencia</p>
          <h2>La forma del aroma.</h2>
          <p>
            Un horizonte azul para la sal marina. Tres hojas para la calidez de la canela. Cada
            vela de LUMINNI tiene una forma y un color que te ayudan a imaginar su aroma antes
            de encenderla.
          </p>
          <Link className="under" href="/manifiesto">
            Conoce LUMINNI <Icon name="right" size={18} />
          </Link>
        </div>
      </section>
      <nav aria-label="Información de compra" className="shell services">
        {services.map(({ icon, label, href }) => (
          <a href={href} key={icon}>
            <span>
              <Image
                src={`/brand/highlight-${icon}.png`}
                width={1080}
                height={1920}
                alt=""
                unoptimized
              />
            </span>
            {label}
            <Icon name="right" size={17} />
          </a>
        ))}
      </nav>
    </>
  );
}
