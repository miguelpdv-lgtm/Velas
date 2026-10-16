-- Qué foto es la portada de cada vela: la de las listas (portada, rejillas,
-- bolsa, checkout) y la que abre su página. Indexa [image, ...gallery];
-- todas arrancan en 1, la foto de lado, sin cambiar el orden de la galería.

alter table public.products
  add column if not exists featured_shot integer not null default 0 check (featured_shot >= 0);

comment on column public.products.featured_shot is
  'Qué foto de [image, ...gallery] es la portada de la vela: la de las listas y la que abre su página. 0 = image, 1 = la primera de gallery.';

update public.products set featured_shot = 1, updated_at = now();
