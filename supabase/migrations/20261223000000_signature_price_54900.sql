-- Actualiza el precio oficial de la colección Signature a $54.900 COP
-- y habilita las ventas (`active = true`) para activar carrito y checkout.
-- Nota: `weight_g` se mantiene sin cambios hasta confirmar el peso neto.
update public.products
set price_cop = 54900,
    sale_price_cop = null,
    sale_until = null,
    active = true
where collection_slug = 'signature';
