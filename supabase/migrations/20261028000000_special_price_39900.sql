-- Última bajada: las velas de Halloween 2026 a $39.900, precio especial
-- sin descuento ni precio tachado.
update public.products
set price_cop = 39900,
    sale_price_cop = null,
    sale_until = null,
    updated_at = now()
where collection_slug = 'halloween-2026';
