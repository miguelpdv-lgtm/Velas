-- Signature se prepara sin activar ventas ni alterar las referencias anteriores.
insert into public.collections
  (slug, name, year, number, status, theme, title_top, title_em, intro, accent, cover, sort_order)
values
  ('signature', 'Signature', 2026, '03', 'current', 'bone', 'Colección', 'Signature',
   'La forma del aroma.', '#121210',
   '{"src":"/signature/coleccion.webp","alt":"Colección Signature de LUMINNI"}', 0)
on conflict (slug) do nothing;

-- El esquema exige un precio positivo. Verificar el precio de referencia
-- y el contenido neto antes de habilitar cada producto. weight_g es obligatorio,
-- por lo que 0 representa un peso pendiente y se omite en la tienda.
insert into public.products
  (slug, collection_slug, index, name, display_top, display_em, alias, inspiration,
   quote, scent, scent_description, notes, story, object_specs, price_cop,
   tint, active, weight_g, image, gallery)
select slug, 'signature', position_id, name, name, '', '', '', quote, family,
       description, jsonb_build_object('list', notes), array[]::text[], '[]'::jsonb,
       39900, tint, false, 0,
       jsonb_build_object('src', '/signature/' || slug || '.webp', 'alt', 'Vela aromática ' || name || ' de LUMINNI'),
       jsonb_build_array(jsonb_build_object('src', '/signature/' || slug || '-cover.webp', 'alt', name || ' · ' || notes))
from (values
  (1, 'amber-fall', 'Amber Fall', 'Dulce', 'Calabaza · Canela · Vainilla', 'El otoño también se siente en casa.', 'La canela llega primero, como al abrir la puerta del horno. Después se siente la calabaza y queda un fondo suave de vainilla.', '#F9DCC1'),
  (2, 'first-tide', 'First Tide', 'Fresco', 'Sal marina · Eucalipto', 'La primera brisa del día.', 'Abres la ventana y entra el aire del mar. La sal marina se mezcla con el verde fresco del eucalipto.', '#D6E5ED'),
  (3, 'midnight-garden', 'Midnight Garden', 'Floral', 'Rosa · Cereza negra · Merlot', 'Hay flores que pertenecen a la noche.', 'Quedan dos copas sobre la mesa y un ramo de rosas recién cortadas. La cereza negra y el Merlot le dan profundidad al aroma floral.', '#F7D5D5'),
  (4, 'afterglow', 'Afterglow', 'Ahumado', 'Arce · Clavo · Humo', 'El calor que permanece.', 'La leña ya es brasa. Entre las últimas hebras de humo se asoma la dulzura del arce con un toque de clavo.', '#F2E3CC')
) as candles(position_id, slug, name, family, notes, quote, description, tint)
on conflict (slug) do nothing;
