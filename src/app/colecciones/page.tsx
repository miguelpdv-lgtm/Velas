import { Collection } from "@/components/Collection";
export const metadata = {
  title: "Colección Signature",
  alternates: { canonical: "/colecciones" },
};
export default function Page() {
  return <Collection page />;
}
