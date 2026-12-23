import Image from "next/image";
import Link from "next/link";
import { Hero } from "@/components/Hero";
import { Collection } from "@/components/Collection";
import { Icon } from "@/components/Icons";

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
    </>
  );
}
