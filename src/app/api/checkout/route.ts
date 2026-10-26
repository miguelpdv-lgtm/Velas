import { NextResponse, after } from "next/server";
import { getCatalogFresh } from "@/lib/catalog";
import { findProduct } from "@/lib/collections";
import { unitPrice } from "@/lib/pricing";
import { getDepartment, quoteShipping } from "@/lib/shipping";
import { buildCheckoutSession, newReference } from "@/lib/payments";
import { createPendingOrder, type OrderTracking } from "@/lib/orders";
import { hashEmail, hashPhone, sendTikTokEvents, userFromRequest } from "@/lib/tiktok-server";

export const runtime = "nodejs";

type IncomingLine = { slug: string; qty: number };

type IncomingCustomer = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  legalId?: string;
};

type IncomingShipping = {
  department?: string;
  city?: string;
  address?: string;
  addressExtra?: string;
  notes?: string;
};

/**
 * Prices, shipping and the signed total are all computed here. The browser
 * sends slugs and quantities only — anything it claims about money is
 * ignored. Unit prices come from the products table and go through
 * unitPrice() (see lib/pricing.ts),
 * the same launch discount shown in the product page — one shared
 * calculation, so what the cart previews is exactly what gets charged.
 * The full shipping address is collected here too (not just for Bold's
 * checkout): it's persisted against the payment reference so it's on hand
 * for fulfilment once the payment is approved.
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const { lines, customer, shipping, tracking: incomingTracking } = payload as {
    lines?: IncomingLine[];
    customer?: IncomingCustomer;
    shipping?: IncomingShipping;
    tracking?: { external_id?: string; url?: string };
  };

  if (!Array.isArray(lines) || lines.length === 0) {
    return NextResponse.json({ error: "empty_bag" }, { status: 400 });
  }

  const catalog = await getCatalogFresh();
  const priced = lines.flatMap((line) => {
    const found = findProduct(catalog, String(line?.slug ?? ""));
    const qty = Math.max(1, Math.min(6, Math.round(Number(line?.qty) || 0)));
    if (!found) return [];
    const unit = unitPrice(found.product);
    return [
      {
        slug: found.product.slug,
        name: found.product.name,
        qty,
        unit,
        total: unit * qty,
      },
    ];
  });

  if (priced.length === 0) {
    return NextResponse.json({ error: "unknown_products" }, { status: 400 });
  }

  const firstName = String(customer?.firstName ?? "").trim();
  const lastName = String(customer?.lastName ?? "").trim();
  const email = String(customer?.email ?? "").trim();
  const phone = String(customer?.phone ?? "").trim();
  const department = getDepartment(String(shipping?.department ?? ""));
  const city = String(shipping?.city ?? "").trim();
  const address = String(shipping?.address ?? "").trim();

  if (!firstName || !lastName || !email || !phone || !department || !city || !address) {
    return NextResponse.json({ error: "invalid_customer_or_address" }, { status: 400 });
  }

  const subtotal = priced.reduce((sum, line) => sum + line.total, 0);
  const totalQty = priced.reduce((sum, line) => sum + line.qty, 0);
  const quote = quoteShipping(department.code, subtotal, totalQty);

  if (!quote) {
    return NextResponse.json({ error: "invalid_department" }, { status: 400 });
  }

  const total = subtotal + quote.cost;
  const reference = newReference();

  // Lo que necesita la Events API de TikTok para atribuir la compra cuando
  // el webhook de Bold la confirme: quién, desde qué navegador y qué anuncio.
  const browser = userFromRequest(request);
  const tracking: OrderTracking = {
    ...browser,
    external_id: /^[a-f0-9]{64}$/.test(String(incomingTracking?.external_id ?? ""))
      ? incomingTracking?.external_id
      : undefined,
    url: typeof incomingTracking?.url === "string" ? incomingTracking.url.slice(0, 500) : undefined,
  };

  await createPendingOrder({
    tracking,
    reference,
    customer: {
      firstName,
      lastName,
      email,
      phone,
      legalId: customer?.legalId,
    },
    shippingAddress: {
      department: department.code,
      city,
      address,
      addressExtra: shipping?.addressExtra,
      notes: shipping?.notes,
    },
    lines: priced,
    subtotal,
    shippingCost: quote.cost,
    total,
    shippingQuote: { source: "static", zoneLabel: quote.zone.label, eta: quote.zone.eta },
  });

  const session = buildCheckoutSession(total, reference);

  // El gemelo de servidor del PlaceAnOrder del navegador (mismo event_id).
  after(() =>
    sendTikTokEvents([
      {
        event: "PlaceAnOrder",
        event_id: `order-${reference}`,
        url: tracking.url,
        value: total,
        contents: priced.map((l) => ({
          content_id: l.slug,
          content_type: "product",
          content_name: l.name,
          quantity: l.qty,
          price: l.unit,
        })),
        user: {
          ...browser,
          external_id: tracking.external_id,
          email: hashEmail(email),
          phone: hashPhone(phone),
        },
      },
    ]),
  );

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
