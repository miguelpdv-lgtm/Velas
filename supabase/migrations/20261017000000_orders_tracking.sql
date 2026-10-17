-- Atribución del navegador al crear el pedido: ip, user_agent, cookies de
-- TikTok (_ttp, ttclid), external_id cifrado y la url del checkout. El
-- webhook de Bold la usa para mandar la compra a la Events API de TikTok
-- con la misma persona y el mismo anuncio que vio el navegador.

alter table public.orders add column if not exists tracking jsonb;

comment on column public.orders.tracking is
  'Atribución del navegador al crear el pedido (ip, user_agent, ttp, ttclid, external_id cifrado, url), para enviar la compra a la Events API de TikTok desde el webhook.';
