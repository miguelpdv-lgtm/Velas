import Link from "next/link";
export default function NotFound() {
  return (
    <section className="shell page-head">
      <p className="meta">404</p>
      <h1>No encontramos esa página.</h1>
      <Link className="btn" href="/">
        Volver al inicio
      </Link>
    </section>
  );
}
