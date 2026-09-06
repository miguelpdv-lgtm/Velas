-- Precio de lista definitivo: $69.000 COP por vela.
--
-- La semilla original (20260905010000_products.sql) sembró $89.000. El
-- precio real de lanzamiento es $69.000; el descuento de lanzamiento del
-- 10% (hasta el 31 de octubre de 2026) vive en src/lib/pricing.ts y se
-- aplica en el checkout, no aquí — esta tabla guarda el precio de lista.

update public.products
set price_cop = 69000,
    updated_at = now()
where collection_slug = 'halloween-2026'
  and price_cop <> 69000;
