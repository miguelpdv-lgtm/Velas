-- Precio de lista sube $10.000: de $69.000 a $79.000 COP por vela.
--
-- El descuento de lanzamiento del 10% (hasta el 31 de octubre de 2026)
-- vive en src/lib/pricing.ts y se aplica sobre este precio en el checkout.

update public.products
set price_cop = 79000,
    updated_at = now()
where collection_slug = 'halloween-2026'
  and price_cop <> 79000;
