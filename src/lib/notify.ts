import "server-only";
import { Resend } from "resend";
import type { Order } from "./orders";
import { formatCOP } from "./money";
import { getDepartment } from "./shipping";

/**
 * Aviso interno de venta — Resend.
 *
 * Cada pago aprobado (webhook de Bold, SALE_APPROVED) manda un correo a la
 * administración con todo lo necesario para despachar y para escribirle al
 * cliente por WhatsApp, que es por donde se confirman los detalles.
 *
 * Required env (see .env.example):
 *   RESEND_API_KEY      API key de Resend, server-only
 *   ORDER_ALERT_TO      opcional, destinatario (por defecto el de abajo)
 *
 * El remitente usa el dominio ordenio.shop, que tiene que estar verificado
 * en Resend. Sin RESEND_API_KEY no se manda nada y se deja un aviso en el
 * log: el pedido ya quedó pagado en Supabase y eso es lo que importa.
 */

const FROM = "LUMINNI <luminni@ordenio.shop>";
const DEFAULT_TO = "mpdv008@gmail.com";

export async function notifyNewOrder(order: Order, paymentId: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn("[luminni] RESEND_API_KEY sin definir: no se envió el aviso del pedido", order.reference);
    return;
  }

  const to = process.env.ORDER_ALERT_TO || DEFAULT_TO;
  const { error } = await new Resend(key).emails.send({
    from: FROM,
    to,
    subject: `Nuevo pedido en LUMINNI · ${order.reference}`,
    html: renderHtml(order, paymentId),
    text: renderText(order, paymentId),
  });

  if (error) {
    console.error("[luminni] no se pudo enviar el aviso del pedido", order.reference, error.message);
  }
}

/* ------------------------------------------------------------------ */

function details(order: Order, paymentId: string) {
  const { customer: c, shippingAddress: a } = order;
  const phoneDigits = c.phone.replace(/\D/g, "");
  // Números colombianos de 10 dígitos llegan sin indicativo.
  const waNumber = phoneDigits.length === 10 ? `57${phoneDigits}` : phoneDigits;

  return {
    name: `${c.firstName} ${c.lastName}`,
    email: c.email,
    phone: c.phone,
    whatsapp: `https://wa.me/${waNumber}`,
    legalId: c.legalId || "—",
    department: getDepartment(a.department)?.name ?? a.department,
    city: a.city,
    address: a.address,
    addressExtra: a.addressExtra || "—",
    notes: a.notes || "—",
    date: new Intl.DateTimeFormat("es-CO", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "America/Bogota",
    }).format(new Date()),
    paymentId,
  };
}

function renderText(order: Order, paymentId: string): string {
  const d = details(order, paymentId);
  const lines = order.lines
    .map((l) => `- ${l.qty} × ${l.name} (${formatCOP(l.unit)} c/u) = ${formatCOP(l.total)}`)
    .join("\n");

  return [
    `Nuevo pedido en LUMINNI — ${order.reference}`,
    `Fecha: ${d.date}`,
    `Transacción Bold: ${d.paymentId}`,
    "",
    "CLIENTE",
    `Nombre: ${d.name}`,
    `Correo: ${d.email}`,
    `Teléfono / WhatsApp: ${d.phone} (${d.whatsapp})`,
    `Documento: ${d.legalId}`,
    "",
    "ENVÍO",
    `Departamento: ${d.department}`,
    `Ciudad: ${d.city}`,
    `Dirección: ${d.address}`,
    `Complemento: ${d.addressExtra}`,
    `Notas: ${d.notes}`,
    `Zona: ${order.shippingQuote.zoneLabel} (${order.shippingQuote.eta})`,
    "",
    "PRODUCTOS",
    lines,
    "",
    `Subtotal: ${formatCOP(order.subtotal)}`,
    `Envío: ${order.shippingCost === 0 ? "Gratis" : formatCOP(order.shippingCost)}`,
    `TOTAL PAGADO: ${formatCOP(order.total)}`,
  ].join("\n");
}

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function row(label: string, value: string): string {
  return `<tr><td style="padding:6px 12px 6px 0;color:#6b665e;white-space:nowrap;vertical-align:top">${label}</td><td style="padding:6px 0;color:#141311">${value}</td></tr>`;
}

function section(title: string, body: string): string {
  return `<h2 style="margin:28px 0 8px;font:600 11px/1.4 monospace;letter-spacing:.12em;text-transform:uppercase;color:#BB603B">${title}</h2>${body}`;
}

function renderHtml(order: Order, paymentId: string): string {
  const d = details(order, paymentId);

  const products = order.lines
    .map(
      (l) =>
        `<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid #e9e4da">${l.qty} × ${esc(l.name)}</td><td style="padding:8px 12px 8px 0;border-bottom:1px solid #e9e4da;color:#6b665e">${formatCOP(l.unit)} c/u</td><td style="padding:8px 0;border-bottom:1px solid #e9e4da;text-align:right">${formatCOP(l.total)}</td></tr>`,
    )
    .join("");

  return `<!doctype html>
<html lang="es"><body style="margin:0;padding:24px;background:#f4f1ea;font:15px/1.5 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#141311">
<div style="max-width:560px;margin:0 auto;background:#fff;padding:32px;border:1px solid #e9e4da">
  <p style="margin:0;font:600 11px/1.4 monospace;letter-spacing:.12em;text-transform:uppercase;color:#6b665e">Nuevo pedido · pago aprobado</p>
  <h1 style="margin:8px 0 4px;font:500 26px/1.2 Georgia,serif">${esc(order.reference)}</h1>
  <p style="margin:0;color:#6b665e">${esc(d.date)} · Bold ${esc(d.paymentId)}</p>
  <p style="margin:20px 0 0;font-size:22px"><strong>${formatCOP(order.total)}</strong></p>

  ${section(
    "Cliente",
    `<table style="border-collapse:collapse">${[
      row("Nombre", esc(d.name)),
      row("Correo", `<a href="mailto:${esc(d.email)}">${esc(d.email)}</a>`),
      row("WhatsApp", `<a href="${esc(d.whatsapp)}">${esc(d.phone)}</a>`),
      row("Documento", esc(d.legalId)),
    ].join("")}</table>`,
  )}

  ${section(
    "Envío",
    `<table style="border-collapse:collapse">${[
      row("Departamento", esc(d.department)),
      row("Ciudad", esc(d.city)),
      row("Dirección", esc(d.address)),
      row("Complemento", esc(d.addressExtra)),
      row("Notas", esc(d.notes)),
      row("Zona", `${esc(order.shippingQuote.zoneLabel)} (${esc(order.shippingQuote.eta)})`),
    ].join("")}</table>`,
  )}

  ${section(
    "Productos",
    `<table style="width:100%;border-collapse:collapse">${products}
      <tr><td colspan="2" style="padding:10px 12px 4px 0;color:#6b665e">Subtotal</td><td style="padding:10px 0 4px;text-align:right">${formatCOP(order.subtotal)}</td></tr>
      <tr><td colspan="2" style="padding:4px 12px 4px 0;color:#6b665e">Envío</td><td style="padding:4px 0;text-align:right">${order.shippingCost === 0 ? "Gratis" : formatCOP(order.shippingCost)}</td></tr>
      <tr><td colspan="2" style="padding:8px 12px 0 0"><strong>Total pagado</strong></td><td style="padding:8px 0 0;text-align:right"><strong>${formatCOP(order.total)}</strong></td></tr>
    </table>`,
  )}

  <p style="margin:28px 0 0">
    <a href="${esc(d.whatsapp)}" style="display:inline-block;padding:12px 20px;background:#141311;color:#f4f1ea;text-decoration:none;font-size:14px">Escribirle por WhatsApp</a>
  </p>
</div>
</body></html>`;
}
