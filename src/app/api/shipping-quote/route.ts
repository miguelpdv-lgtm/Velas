import { NextResponse } from "next/server";
import { findProduct } from "@/lib/collections";
import { getDepartment } from "@/lib/shipping";
import { type EnviaAddress } from "@/lib/envia";
import { resolveShipping } from "@/lib/shippingQuote";

export const runtime = "nodejs";

type IncomingLine = { slug: string; qty: number };

/**
 * Live shipping quote for the checkout form's price preview — same
 * resolution logic as `/api/checkout` (Envia first, static zone rate as
 * fallback), so what the customer sees here matches what they're charged.
 * Unlike `/api/checkout`, this never touches Supabase or Bold: it's called
 * on every address edit, not just on submit.
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const { lines, department: departmentCode, postalCode: rawPostalCode } = payload as {
    lines?: IncomingLine[];
    department?: string;
    postalCode?: string;
  };

  const department = getDepartment(String(departmentCode ?? ""));
  if (!department) {
    return NextResponse.json({ error: "invalid_department" }, { status: 400 });
  }

  const priced = Array.isArray(lines)
    ? lines.flatMap((line) => {
        const found = findProduct(String(line?.slug ?? ""));
        const qty = Math.max(1, Math.min(6, Math.round(Number(line?.qty) || 0)));
        return found ? [{ qty, total: found.product.priceCOP * qty }] : [];
      })
    : [];

  const totalQty = priced.reduce((sum, line) => sum + line.qty, 0) || 1;
  const subtotal = priced.reduce((sum, line) => sum + line.total, 0);
  const postalCode = String(rawPostalCode ?? department.postalCode);

  // Name/phone/street don't affect a rate quote — only city/state/postalCode
  // and package weight do — so placeholders are fine before the customer
  // has filled in the rest of the form.
  const destination: EnviaAddress = {
    name: "Cliente",
    phone: "3000000000",
    street: "-",
    city: department.name,
    state: department.code,
    country: "CO",
    postalCode,
  };

  const { cost, label, eta, free } = await resolveShipping(
    department,
    destination,
    totalQty,
    subtotal,
  );

  return NextResponse.json({ cost, label, eta, free });
}
