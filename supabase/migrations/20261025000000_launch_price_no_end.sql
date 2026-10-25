-- El precio de lanzamiento ($59.900, antes $79.000) ya no termina el 31 de
-- octubre: queda vigente sin fecha hasta que se decida cambiarlo. Con
-- sale_until en null, pricing.ts sigue aplicando sale_price_cop.
update public.products
set sale_until = null
where sale_price_cop is not null;
