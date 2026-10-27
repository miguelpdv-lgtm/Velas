import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Order persistence — Supabase.
 *
 * Bridges the checkout API (which sees the customer's shipping address) and
 * the Bold webhook (which only gets a payment reference back), so the order
 * is on hand under that same reference no matter what needs it later. This
 * is the only place in the app that touches a database, and it's
 * server-only: the service-role key bypasses row-level security, so it must
 * never reach the browser. There's no client-side Supabase usage anywhere
 * in this repo.
 *
 * `carrier`/`trackingNumber`/`trackUrl`/`labelUrl` and `markOrderShipped`/
 * `markOrderShipmentError` are provider-agnostic — nothing writes them today
 * (there's no shipping carrier integration wired up), they're just here for
 * whatever fulfils orders next to call.
 *
 * Required env (see .env.example):
 *   SUPABASE_URL               project REST/API URL
 *   SUPABASE_SERVICE_ROLE_KEY  service-role secret, server-only
 *
 * If these aren't set, every function here returns `null`/no-ops instead of
 * throwing — checkout still completes and payment still works, it just
 * degrades to no automatic fulfilment (same "not configured yet" spirit as
 * `payments.ts`'s `sandbox` flag).
 */

export type OrderStatus =
  | "pending"
  | "paid"
  | "shipped"
  | "shipment_error"
  | "declined";

export type OrderCustomer = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  legalId?: string;
};

export type OrderShippingAddress = {
  department: string;
  city: string;
  address: string;
  addressExtra?: string;
  notes?: string;
};

export type OrderLine = {
  slug: string;
  name: string;
  qty: number;
  unit: number;
  total: number;
};

/**
 * Atribución del navegador que guardaban los pedidos para la Events API de
 * TikTok (ya retirada). Los pedidos nuevos no la llevan; la columna
 * `orders.tracking` queda solo por los pedidos antiguos.
 */
export type OrderTracking = {
  ip?: string;
  user_agent?: string;
  ttp?: string;
  ttclid?: string;
  external_id?: string;
  url?: string;
};

export type ShippingQuoteSource = { source: "static"; zoneLabel: string; eta: string };

export type Order = {
  reference: string;
  status: OrderStatus;
  customer: OrderCustomer;
  shippingAddress: OrderShippingAddress;
  lines: OrderLine[];
  subtotal: number;
  shippingCost: number;
  total: number;
  shippingQuote: ShippingQuoteSource;
  tracking: OrderTracking | null;
  carrier: string | null;
  trackingNumber: string | null;
  trackUrl: string | null;
  labelUrl: string | null;
};

let client: SupabaseClient | null | undefined;

function getClient(): SupabaseClient | null {
  if (client !== undefined) return client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.warn(
      "[luminni] Supabase not configured — orders won't be persisted, shipments won't auto-generate.",
    );
    client = null;
    return client;
  }

  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

type OrderRow = {
  reference: string;
  status: OrderStatus;
  customer: OrderCustomer;
  shipping_address: OrderShippingAddress;
  lines: OrderLine[];
  subtotal: number;
  shipping_cost: number;
  total: number;
  shipping_quote: ShippingQuoteSource;
  tracking: OrderTracking | null;
  carrier: string | null;
  tracking_number: string | null;
  track_url: string | null;
  label_url: string | null;
};

function fromRow(row: OrderRow): Order {
  return {
    reference: row.reference,
    status: row.status,
    customer: row.customer,
    shippingAddress: row.shipping_address,
    lines: row.lines,
    subtotal: row.subtotal,
    shippingCost: row.shipping_cost,
    total: row.total,
    shippingQuote: row.shipping_quote,
    tracking: row.tracking ?? null,
    carrier: row.carrier,
    trackingNumber: row.tracking_number,
    trackUrl: row.track_url,
    labelUrl: row.label_url,
  };
}

export async function createPendingOrder(input: {
  reference: string;
  customer: OrderCustomer;
  shippingAddress: OrderShippingAddress;
  lines: OrderLine[];
  subtotal: number;
  shippingCost: number;
  total: number;
  shippingQuote: ShippingQuoteSource;
  tracking?: OrderTracking;
}): Promise<Order | null> {
  const supabase = getClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("orders")
    .insert({
      reference: input.reference,
      status: "pending",
      customer: input.customer,
      shipping_address: input.shippingAddress,
      lines: input.lines,
      subtotal: input.subtotal,
      shipping_cost: input.shippingCost,
      total: input.total,
      shipping_quote: input.shippingQuote,
      tracking: input.tracking ?? null,
    })
    .select()
    .single();

  if (error) {
    console.error("[luminni] createPendingOrder failed", input.reference, error.message);
    return null;
  }

  return fromRow(data as OrderRow);
}

export async function getOrderByReference(
  reference: string,
): Promise<Order | null> {
  const supabase = getClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("orders")
    .select()
    .eq("reference", reference)
    .maybeSingle();

  if (error || !data) return null;
  return fromRow(data as OrderRow);
}

export async function markOrderPaid(
  reference: string,
  paymentTransactionId: string,
): Promise<void> {
  const supabase = getClient();
  if (!supabase) return;

  await supabase
    .from("orders")
    .update({
      status: "paid",
      payment_transaction_id: paymentTransactionId,
      paid_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("reference", reference);
}

export async function markOrderDeclined(
  reference: string,
  paymentTransactionId: string,
): Promise<void> {
  const supabase = getClient();
  if (!supabase) return;

  await supabase
    .from("orders")
    .update({
      status: "declined",
      payment_transaction_id: paymentTransactionId,
      updated_at: new Date().toISOString(),
    })
    .eq("reference", reference);
}

export async function markOrderShipped(
  reference: string,
  shipment: {
    carrier: string;
    trackingNumber: string;
    trackUrl: string;
    labelUrl: string;
  },
): Promise<void> {
  const supabase = getClient();
  if (!supabase) return;

  await supabase
    .from("orders")
    .update({
      status: "shipped",
      carrier: shipment.carrier,
      tracking_number: shipment.trackingNumber,
      track_url: shipment.trackUrl,
      label_url: shipment.labelUrl,
      shipped_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("reference", reference);
}

export async function markOrderShipmentError(
  reference: string,
  message: string,
): Promise<void> {
  const supabase = getClient();
  if (!supabase) return;

  await supabase
    .from("orders")
    .update({
      status: "shipment_error",
      shipment_error: message,
      updated_at: new Date().toISOString(),
    })
    .eq("reference", reference);
}
