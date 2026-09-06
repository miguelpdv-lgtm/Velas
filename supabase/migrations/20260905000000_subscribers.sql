-- Newsletter capture. `source` distingue de dónde vino cada correo -por
-- ejemplo "proximamente" para quien se suscribió por el descuento de lanzamiento
-- frente a "newsletter" para el formulario general del sitio ya abierto-
-- así se puede filtrar a quién enviarle qué campaña más adelante.
create table if not exists public.subscribers (
  id          uuid primary key default gen_random_uuid(),
  email       text unique not null,
  source      text not null default 'newsletter',
  created_at  timestamptz not null default now()
);

create index if not exists subscribers_source_idx on public.subscribers (source);

alter table public.subscribers enable row level security;
-- No policies on purpose: only the service-role key (server-only, never
-- shipped to the browser) can read or write this table.
