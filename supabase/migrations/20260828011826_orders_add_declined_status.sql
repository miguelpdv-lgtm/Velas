-- A rejected/declined Bold payment (SALE_REJECTED) needs its own terminal
-- status, distinct from 'pending' — otherwise the confirmation page has no
-- way to tell "still waiting" from "the bank said no".
alter table public.orders drop constraint orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending', 'paid', 'shipped', 'shipment_error', 'declined'));
