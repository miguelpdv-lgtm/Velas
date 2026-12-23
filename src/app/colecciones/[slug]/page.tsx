import { notFound, redirect } from "next/navigation";
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  if (["signature", "halloween-2026", "christmas-2026"].includes((await params).slug))
    redirect("/colecciones");
  notFound();
}
