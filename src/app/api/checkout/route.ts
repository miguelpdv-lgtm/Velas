import { NextResponse } from "next/server";
import { findProduct } from "@/lib/collections";
import { getDepartment, quoteShipping } from "@/lib/shipping";
import { buildCheckoutSession, newReference } from "@/lib/payments";
import { isEnviaConfigured, quoteRates, type EnviaAddress } from "@/lib/envia";
import { createPendingOrder, type ShippingQuoteSource } from "@/lib/orders";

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
  postalCode?: string;
  notes?: string;
};

/**
 * Prices, shipping and the signed total are all computed here. The browser
 * sends slugs and quantities only — anything it claims about money is
 * ignored. The full shipping address is collected here too (not just for
 * Bold's checkout): it's persisted against the payment reference so the
 * webhook can create a real shipment once the payment is approved.
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const { lines, customer, shipping } = payload as {
    lines?: IncomingLine[];
    customer?: IncomingCustomer;
    shipping?: IncomingShipping;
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

  const totalQty = priced.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = priced.reduce((sum, line) => sum + line.total, 0);
  const postalCode = String(shipping?.postalCode ?? department.postalCode);

  const destination: EnviaAddress = {
    name: `${firstName} ${lastName}`.trim(),
    phone,
    street: address,
    city,
    state: department.name,
    country: "CO",
    postalCode,
  };

  const rates = isEnviaConfigured()
    ? await quoteRates(destination, totalQty, subtotal)
    : null;
  const cheapest = rates
    ? rates.reduce((a, b) => (b.totalPrice < a.totalPrice ? b : a))
    : null;

  let shippingCost: number;
  let shippingLabel: string;
  let eta: string;
  let freeShipping: boolean;
  let shippingQuote: ShippingQuoteSource;

  if (cheapest) {
    shippingCost = Math.round(cheapest.totalPrice);
    shippingLabel = cheapest.carrierDescription ?? cheapest.carrier;
    eta = cheapest.deliveryEstimate ?? "";
    freeShipping = false;
    shippingQuote = {
      source: "envia",
      carrier: cheapest.carrier,
      service: cheapest.service,
      eta,
      currency: cheapest.currency,
    };
  } else {
    const staticQuote = quoteShipping(department.code, subtotal);
    if (!staticQuote) {
      return NextResponse.json({ error: "invalid_department" }, { status: 400 });
    }
    shippingCost = staticQuote.cost;
    shippingLabel = staticQuote.zone.label;
    eta = staticQuote.zone.eta;
    freeShipping = staticQuote.free;
    shippingQuote = {
      source: "static",
      zoneLabel: staticQuote.zone.label,
      eta: staticQuote.zone.eta,
    };
  }

  const total = subtotal + shippingCost;
  const reference = newReference();

  await createPendingOrder({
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
      postalCode,
      notes: shipping?.notes,
    },
    lines: priced,
    subtotal,
    shippingCost,
    total,
    shippingQuote,
  });

  const session = buildCheckoutSession(total, reference);

  return NextResponse.json({
    lines: priced,
    subtotal,
    shipping: shippingCost,
    shippingLabel,
    eta,
    freeShipping,
    total,
    session,
  });
}
