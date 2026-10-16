-- Portada nueva: las cuatro velas vistas desde arriba, como cuatro mundos
-- sobre una órbita. Dos composiciones hechas en el lienzo de diseño, una
-- apaisada y otra vertical; ya traen su tono, así que no llevan filtro.

update public.collections
set cover = jsonb_build_object(
      'src', '/colecciones/hero-pc-v2.jpg',
      'focus', 'center 30%',
      'alt', 'Las cuatro velas de la colección vistas desde arriba, como cuatro mundos redondos sobre una órbita en la oscuridad',
      'portrait', jsonb_build_object('src', '/colecciones/hero-movil.jpg', 'focus', 'center 30%')
    ),
    updated_at = now()
where slug = 'halloween-2026';
