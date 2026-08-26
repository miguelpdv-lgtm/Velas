import { NextResponse } from "next/server";
import { findProduct } from "@/lib/collections";
import { quoteShipping } from "@/lib/shipping";
import { buildCheckoutSession } from "@/lib/payments";

export const runtime = "nodejs";

type IncomingLine = { slug: string; qty: number };

/**
 * Prices, shipping and the signed total are all computed here. The browser
 * sends slugs and quantities only — anything it claims about money is ignored.
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const { lines, department } = payload as {
    lines?: IncomingLine[];
    department?: string;
  };

  if (!Array.isArray(lines) || lines.length === 0) {
    return NextResponse.json({ error: "empty_bag" }, { status: 400 });
  }

  const priced = lines.flatMap((line) => {
    const found = findProduct(String(line?.slug ?? ""));
    const qty = Math.max(1, Math.min(6, Math.round(Number(line?.qty) || 0)));
    if (!found) return [];
    return [
      {
        slug: found.product.slug,
        name: found.product.name,
        qty,
        unit: found.product.priceCOP,
        total: found.product.priceCOP * qty,
      },
    ];
  });

  if (priced.length === 0) {
    return NextResponse.json({ error: "unknown_products" }, { status: 400 });
  }

  const subtotal = priced.reduce((sum, line) => sum + line.total, 0);
  const quote = quoteShipping(String(department ?? ""), subtotal);

  if (!quote) {
    return NextResponse.json({ error: "invalid_department" }, { status: 400 });
  }

  const total = subtotal + quote.cost;
  const session = buildCheckoutSession(total);

  return NextResponse.json({
    lines: priced,
    subtotal,
    shipping: quote.cost,
    shippingLabel: quote.zone.label,
    eta: quote.zone.eta,
    freeShipping: quote.free,
    total,
    session,
  });
}
