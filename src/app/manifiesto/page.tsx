import Image from "next/image";
import { Collection } from "@/components/Collection";
export const metadata = { title: "Nuestra esencia" };
export default function Page() {
  return (
    <>
      <section className="split">
        <Image
          src="/signature/tarjetas.webp"
          alt="Tarjetas de las seis fragancias de LUMINNI"
          width={1448}
          height={1086}
          unoptimized
        />
        <div>
          <p className="meta">Nuestra esencia</p>
          <h1>La forma del aroma.</h1>
          <p>
            En nuestro taller en Barranquilla hacemos velas aromáticas para el hogar. Antes de
            encender una mecha, puedes reconocer cada aroma por su color y su forma.
          </p>
          <p>
            Las ondas azules de First Tide siguen la corriente del mar. En Amber Fall, tres
            hojas se mueven con el viento. Midnight Garden guarda el perfil de una rosa,
            Afterglow dibuja el último giro del humo, Sunlit concentra la luz en un disco
            dorado y Ruby Spritz captura la efervescencia en seis burbujas.
          </p>
        </div>
      </section>
      <Collection />
    </>
  );
}
