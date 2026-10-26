-- Precio especial: las velas de Halloween 2026 pasan a $50.000, sin
-- descuento ni precio tachado. price_cop es lo que se cobra; sin
-- sale_price_cop ni sale_until, pricing.ts no aplica ninguna oferta.
-- Sustituye a 20261025000000_launch_price_no_end.
update public.products
set price_cop = 50000,
    sale_price_cop = null,
    sale_until = null,
    updated_at = now()
where collection_slug = 'halloween-2026';
