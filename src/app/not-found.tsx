import Link from "next/link";
import { Headline } from "@/components/Headline";

export default function NotFound() {
  return (
    <div
      className="shell page-head"
      data-theme="obsidian"
      style={{ borderBottom: "none", minHeight: "72svh" }}
    >
      <p className="meta meta-accent">404</p>
      <Headline as="h1" size="d-md" top="Este mundo" em="todavía no existe." />
      <p className="lede">
        La página que buscabas se cerró, se movió, o nunca llegó a abrirse.
      </p>
      <div
        style={{
          display: "flex",
          gap: "2.5rem",
          marginTop: "1.5rem",
          flexWrap: "wrap",
        }}
      >
        <Link href="/" className="cta">
          Volver a la casa <span className="arrow">&#8600;</span>
        </Link>
        <Link href="/colecciones" className="cta">
          Ver las colecciones <span className="arrow">&#8600;</span>
        </Link>
      </div>
    </div>
  );
}
