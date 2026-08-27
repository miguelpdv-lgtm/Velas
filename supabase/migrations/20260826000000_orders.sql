-- Bridges checkout (address collected in the browser) and the Bold webhook
-- (which only gets a payment reference back) so a shipping label can be
-- created automatically once a payment is approved.
create table if not exists public.orders (
  id                 uuid primary key default gen_random_uuid(),
  reference          text unique not null,
  status             text not null default 'pending'
                      check (status in ('pending', 'paid', 'shipped', 'shipment_error')),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),

  customer           jsonb not null,
  shipping_address   jsonb not null,
  lines              jsonb not null,

  subtotal           integer not null,
  shipping_cost      integer not null,
  total              integer not null,
  shipping_quote     jsonb not null,

  payment_transaction_id text,
  paid_at            timestamptz,

  carrier            text,
  tracking_number    text,
  track_url          text,
  label_url          text,
  shipment_error     text,
  shipped_at         timestamptz
);

create index if not exists orders_status_idx on public.orders (status);

alter table public.orders enable row level security;
-- No policies on purpose: only the service-role key (server-only, never
-- shipped to the browser) can read or write this table.
