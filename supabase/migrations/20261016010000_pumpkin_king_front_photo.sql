-- Pumpkin King estrena foto de frente: mejores proporciones, la vela entera
-- con su etiqueta legible. Nombre de archivo nuevo a propósito, para que
-- ninguna caché de imágenes siga sirviendo la anterior.

update public.products
set image = image || jsonb_build_object(
      'src', '/objetos/pumpkin-king-frente.jpg',
      'alt', 'Vela The Pumpkin King con su tapa de madera y la etiqueta de LUMINNI al frente, sobre una mesa de madera entre calabazas pequeñas, canela, nuez moscada, una hoja seca y un lazo negro'
    ),
    updated_at = now()
where slug = 'pumpkin-king';

-- La portada en el móvil usa esa misma foto.
update public.collections
set cover = jsonb_set(cover, '{portrait,src}', '"/objetos/pumpkin-king-frente.jpg"'),
    updated_at = now()
where slug = 'halloween-2026';
