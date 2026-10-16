-- Portada nueva y un mismo tono para todas las fotografías.
--
-- La portada pasa a la foto apaisada de Pumpkin King en su mesa de otoño;
-- en el móvil (`portrait`) se usa la foto de producto normal, porque el
-- hueco es vertical y la apaisada deja la vela fuera del encuadre.
--
-- Las fotos de producto vienen cada una con su luz -azul pálido, naranja,
-- pizarra, rayas-, y en las páginas obsidiana saltaban como fotos de
-- catálogo ajeno. El filtro las baja de luz, les quita algo de color y las
-- empuja hacia el ámbar de la marca, sin reencuadrar ni retocar nada. Vive
-- en la fila (`filter` dentro de cada media), así que se ajusta aquí sin
-- desplegar.

update public.collections
set cover = jsonb_build_object(
      'src', '/colecciones/halloween-2026-hero.jpg',
      'focus', '70% center',
      'filter', 'brightness(0.86) contrast(1.08) saturate(0.82) sepia(0.14)',
      'alt', 'La vela Pumpkin King con su tapa de madera sobre una mesa de otoño, entre calabazas pequeñas, canela, nuez moscada, hojas secas y un lazo negro, con la luz de la tarde sobre la pared',
      'portrait', jsonb_build_object('src', '/objetos/pumpkin-king.jpg', 'focus', 'center 60%')
    ),
    updated_at = now()
where slug = 'halloween-2026';

update public.products
set image = image || '{"filter": "brightness(0.88) contrast(1.08) saturate(0.82) sepia(0.12)"}'::jsonb,
    gallery = (
      select coalesce(jsonb_agg(g.media || '{"filter": "brightness(0.88) contrast(1.08) saturate(0.82) sepia(0.12)"}'::jsonb order by g.n), '[]'::jsonb)
      from jsonb_array_elements(gallery) with ordinality as g(media, n)
    ),
    updated_at = now();
