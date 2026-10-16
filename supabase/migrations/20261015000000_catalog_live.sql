-- Catálogo en vivo: el sitio deja de leer collections.ts y lee de aquí.
--
-- Cada visita a la tienda consulta estas dos tablas (src/lib/catalog.ts),
-- así que un cambio de precio, texto o foto se hace aquí y se ve al
-- recargar, sin desplegar nada. Esta migración es autosuficiente: crea las
-- tablas si 20260905010000_products nunca se aplicó, agrega las columnas
-- nuevas si sí, y deja el catálogo con los datos vigentes.
--
-- Columnas nuevas:
--   collections.cover / sort_order  portada y orden en el archivo
--   products.image / gallery         fotografías (rutas en /public)
--   products.weight_g                peso aproximado de la vela, en gramos
--   products.sale_price_cop          precio con descuento (null = sin oferta)
--   products.sale_until              fin del descuento (null = sin fecha)

create table if not exists public.collections (
  slug        text primary key,
  name        text not null,
  year        integer not null,
  number      text not null,
  status      text not null check (status in ('current', 'upcoming', 'archive')),
  theme       text not null,
  title_top   text not null,
  title_em    text not null,
  intro       text not null,
  accent      text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.products (
  slug              text primary key,
  collection_slug   text not null references public.collections (slug),
  index             integer not null,
  name              text not null,
  display_top       text not null,
  display_em        text not null,
  alias             text not null,
  inspiration       text not null,
  quote             text not null,
  scent             text not null,
  scent_description text not null,
  notes             jsonb not null,   -- { salida, corazon, fondo }
  story             text[] not null,
  object_specs      jsonb not null,   -- [{ label, value }, ...]
  price_cop         integer not null check (price_cop > 0),
  tint              text not null,
  active            boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists products_collection_idx on public.products (collection_slug);
create index if not exists products_active_idx on public.products (active);

alter table public.collections
  add column if not exists cover      jsonb,
  add column if not exists sort_order integer not null default 0;

alter table public.products
  add column if not exists image          jsonb,
  add column if not exists gallery        jsonb not null default '[]'::jsonb,
  add column if not exists weight_g       integer,
  add column if not exists sale_price_cop integer,
  add column if not exists sale_until     timestamptz;

alter table public.products drop constraint if exists products_sale_price_check;
alter table public.products
  add constraint products_sale_price_check
  check (sale_price_cop is null or (sale_price_cop > 0 and sale_price_cop < price_cop));

alter table public.collections enable row level security;
alter table public.products enable row level security;
-- Sin policies, a propósito: solo la service-role key (server-only) lee y
-- escribe. Igual que orders y subscribers.

-- --------------------------------------------------------------------
-- Datos vigentes. Precio de lista $79.000, con descuento $59.900 hasta el
-- 31 de octubre de 2026 a las 23:59 hora de Colombia.
-- --------------------------------------------------------------------

insert into public.collections
  (slug, name, year, number, status, theme, title_top, title_em, intro, accent, cover, sort_order)
values
  ('halloween-2026', 'HALLOWEEN', 2026, '01', 'current', 'obsidian',
   'La noche tiene', 'cuatro historias.',
   'Cuatro personajes. Cuatro fragancias. Una noche interminable.',
   '#BB603B', '{"src": "/colecciones/halloween-2026.jpg", "focus": "74% center", "alt": "La vela Pumpkin King encendida en la oscuridad: la llama ilumina la calabaza naranja y los murciélagos de cera negra sobre la crema blanca, y deja leer la etiqueta de LUMINNI", "portrait": {"src": "/colecciones/halloween-2026-vertical.jpg"}}'::jsonb, 1),
  ('christmas-2026', 'CHRISTMAS', 2026, '02', 'upcoming', 'christmas',
   'Un mundo está', 'tomando forma.',
   'Una casa que se enciende de fiesta. Canela, pino y luces encendidas hasta el amanecer. Fragmentos de la próxima colección.',
   '#6F2F20', '{"src": "/colecciones/christmas-2026.jpg", "alt": "Un vistazo velado a la próxima colección: ramas de pino y luces cálidas fuera de foco"}'::jsonb, 2)
on conflict (slug) do update set
  name = excluded.name, year = excluded.year, number = excluded.number,
  status = excluded.status, theme = excluded.theme,
  title_top = excluded.title_top, title_em = excluded.title_em,
  intro = excluded.intro, accent = excluded.accent,
  cover = excluded.cover, sort_order = excluded.sort_order,
  updated_at = now();

alter table public.collections alter column cover set not null;

insert into public.products
  (slug, collection_slug, index, name, display_top, display_em, alias,
   inspiration, quote, scent, scent_description, notes, story, object_specs,
   price_cop, sale_price_cop, sale_until, weight_g, image, gallery, tint)
values
  (
    'pumpkin-king',
    'halloween-2026',
    1,
    'Pumpkin King',
    'Pumpkin',
    'King',
    'El Rey Calabaza',
    'Inspirado en la figura del rey esquelético de Halloween.',
    'Él reina donde el otoño nunca termina.',
    'Reinado de otoño',
    'Calabaza especiada con canela, nuez moscada y clavo, envuelta en una crema de mantequilla espesa que la vuelve postre, sobre un fondo largo de vainilla y ámbar.',
    '{"salida": "Canela, nuez moscada, clavo", "corazon": "Calabaza especiada, crema de mantequilla", "fondo": "Ámbar, vainilla"}'::jsonb,
    array[
      'Lleva siglos siendo el mismo rostro tallado, la misma corona que no es corona, el mismo desfile de calabazas y huesos que se repite cada otoño sin falta. Es bueno en lo que hace —tal vez el mejor que ha existido— y aun así, cada año, algo en él se pregunta si el miedo es lo único que sabe ofrecer.',
      'Camina entre árboles secos con las manos cruzadas detrás de la espalda, componiendo discursos que nunca llegará a dar, preguntándose qué se sentiría gobernar algo distinto. Nadie lo ha visto dudar. Todos lo han visto solo.'
    ],
    '[{"label": "Elaboración", "value": "Vertida a mano en lotes pequeños"}, {"label": "Cera", "value": "Mezcla a base de cera de soya"}, {"label": "Peso", "value": "115 g aprox."}, {"label": "Duración", "value": "28 – 32 horas"}, {"label": "Pabilo", "value": "Algodón, sin plomo"}, {"label": "Recipiente", "value": "Vidrio transparente con tapa de madera, reutilizable"}, {"label": "Despacho", "value": "Aprox. 2 días después de la compra"}]'::jsonb,
    79000,
    59900,
    '2026-11-01T05:00:00Z',
    115,
    '{"src": "/objetos/pumpkin-king.jpg", "stageFit": "contain", "alt": "Vela Pumpkin King con su tapa de madera y la etiqueta de LUMINNI al frente, entre calabazas pequeñas, canela, nuez moscada y hojas secas de otoño"}'::jsonb,
    '[{"src": "/objetos/pumpkin-king-perfil.jpg", "stageFit": "contain", "alt": "La vela Pumpkin King de perfil, sin tapa: la cera naranja en el vaso de vidrio y la crema blanca rizada encima"}, {"src": "/objetos/pumpkin-king-cenital.jpg", "stageFit": "contain", "alt": "La vela Pumpkin King desde arriba: la crema de cera blanca rizada sobre la tabla de madera, con canela, nuez moscada y calabazas alrededor"}]'::jsonb,
    '#BB603B'
  ),
  (
    'the-lost-bride',
    'halloween-2026',
    2,
    'The Lost Bride',
    'The Lost',
    'Bride',
    'La Novia Perdida',
    'Inspirado en la novia fallecida que espera su boda.',
    'Dejó las luces encendidas por alguien que nunca llegó.',
    'Ramo marchito',
    'Un ramo de rosas con violeta y tallo verde que alguien dejó junto a una copa olvidada: cereza negra y vino tinto lo van tiñendo por dentro, hasta que solo quedan pachulí y vainilla.',
    '{"salida": "Rosa, violeta, tallo verde", "corazon": "Cereza negra, vino tinto", "fondo": "Pachulí, vainilla"}'::jsonb,
    array[
      'El vestido nunca llegó a estrenarse del todo: quedó a medio abrochar la noche en que todo se detuvo. Desde entonces camina los mismos senderos con el ramo que ya no puede marchitarse más de lo que está, practicando votos que ya nadie escuchará.',
      'No llora. Hace tiempo que superó el llanto. Lo que queda es una costumbre: peinar el velo, enderezar la espalda, y caminar hacia un altar que solo existe en su memoria, con la fe intacta de quien no sabe —o no quiere saber— que la ceremonia ya terminó hace mucho.'
    ],
    '[{"label": "Elaboración", "value": "Vertida a mano en lotes pequeños"}, {"label": "Cera", "value": "Mezcla a base de cera de soya"}, {"label": "Peso", "value": "115 g aprox."}, {"label": "Duración", "value": "28 – 32 horas"}, {"label": "Pabilo", "value": "Algodón, sin plomo"}, {"label": "Recipiente", "value": "Vidrio transparente con tapa de madera, reutilizable"}, {"label": "Despacho", "value": "Aprox. 2 días después de la compra"}]'::jsonb,
    79000,
    59900,
    '2026-11-01T05:00:00Z',
    115,
    '{"src": "/objetos/the-lost-bride.jpg", "stageFit": "contain", "alt": "Vela The Lost Bride con su tapa de madera y la etiqueta de LUMINNI al frente, entre rosas secas, cerezas negras y un velo de tul"}'::jsonb,
    '[{"src": "/objetos/the-lost-bride-perfil.jpg", "stageFit": "contain", "alt": "La vela The Lost Bride de perfil, sin tapa: la cera blanca en el vaso de vidrio y la flor de cera azul pálido encima"}, {"src": "/objetos/the-lost-bride-cenital.jpg", "stageFit": "contain", "alt": "La vela The Lost Bride desde arriba: la flor de cera azul pálido rodeada de rosas secas, cerezas y tul"}]'::jsonb,
    '#8E4F5A'
  ),
  (
    'the-lonely-creature',
    'halloween-2026',
    3,
    'The Lonely Creature',
    'The Lonely',
    'Creature',
    'La Criatura Solitaria',
    'Inspirado en la criatura con tijeras en vez de manos.',
    'Aprendió a reconocer los pasos que nunca regresan.',
    'Jardín abandonado',
    'Una hoguera que alguien encendió en el jardín y nadie apagó: humo de leña y brasa sobre madera quemada, con cedro y un ámbar ahumado que se queda en la ropa.',
    '{"salida": "Humo de leña", "corazon": "Brasa, madera quemada", "fondo": "Cedro, ámbar ahumado"}'::jsonb,
    array[
      'Quedó a medio terminar: tijeras donde deberían ir dedos, una mirada que aprendió a mirar antes de aprender a hablar. Vive solo, al borde de un jardín que él mismo esculpe en formas imposibles —criaturas de arbusto que parecen a punto de moverse—, porque es lo único que sus manos saben hacer sin romper nada.',
      'Nunca ha sostenido una taza. Nunca ha tomado una mano sin dejar marca. Aun así, cada tarde, corta una rosa perfecta y la deja donde alguien pueda encontrarla, sin firma, sin quedarse a ver si la recogen.'
    ],
    '[{"label": "Elaboración", "value": "Vertida a mano en lotes pequeños"}, {"label": "Cera", "value": "Mezcla a base de cera de soya"}, {"label": "Peso", "value": "115 g aprox."}, {"label": "Duración", "value": "28 – 32 horas"}, {"label": "Pabilo", "value": "Algodón, sin plomo"}, {"label": "Recipiente", "value": "Vidrio transparente con tapa de madera, reutilizable"}, {"label": "Despacho", "value": "Aprox. 2 días después de la compra"}]'::jsonb,
    79000,
    59900,
    '2026-11-01T05:00:00Z',
    115,
    '{"src": "/objetos/the-lonely-creature.jpg", "stageFit": "contain", "alt": "Vela The Lonely Creature con su tapa de madera y la etiqueta de LUMINNI al frente, sobre pizarra, junto a unas tijeras antiguas, hojas de eucalipto y leña carbonizada"}'::jsonb,
    '[{"src": "/objetos/the-lonely-creature-perfil.jpg", "stageFit": "contain", "alt": "La vela The Lonely Creature de perfil, sin tapa: la cera gris verdosa en el vaso de vidrio y la crema de cera gris oscuro encima"}, {"src": "/objetos/the-lonely-creature-cenital.jpg", "stageFit": "contain", "alt": "La vela The Lonely Creature desde arriba: la crema de cera gris oscuro sobre pizarra, entre leña carbonizada, tijeras y hojas"}]'::jsonb,
    '#6F7A63'
  ),
  (
    'strange-man',
    'halloween-2026',
    4,
    'Strange Man',
    'Strange',
    'Man',
    'El Hombre Extraño',
    'Inspirado en el espíritu caótico que se cuela entre los mundos.',
    'Nadie sabe adónde va cuando se apaga la vela.',
    'Marea errática',
    'Sal marina y ozono sobre un mar oscuro, con algas y madera arrastrada por la corriente, cerrando en ámbar y almizcle. Huele a intemperie, no a perfume.',
    '{"salida": "Sal marina, ozono", "corazon": "Algas, madera de deriva", "fondo": "Ámbar, almizcle"}'::jsonb,
    array[
      'Aparece cuando el silencio dura demasiado. Nadie lo llama a propósito —simplemente ocurre, como una grieta que se abre cuando una casa se queda demasiado quieta—. Ofrece soluciones que nadie pidió, reordena lo que estaba en calma, y encuentra gracioso lo que a todos los demás les resulta inquietante.',
      'No sigue reglas porque ya rompió las que le tocaban seguir. Rayado, torcido, siempre a medio camino entre un chiste y una amenaza, desaparece tan rápido como llegó, dejando la casa distinta de como la encontró.'
    ],
    '[{"label": "Elaboración", "value": "Vertida a mano en lotes pequeños"}, {"label": "Cera", "value": "Mezcla a base de cera de soya"}, {"label": "Peso", "value": "115 g aprox."}, {"label": "Duración", "value": "28 – 32 horas"}, {"label": "Pabilo", "value": "Algodón, sin plomo"}, {"label": "Recipiente", "value": "Vidrio transparente con tapa de madera, reutilizable"}, {"label": "Despacho", "value": "Aprox. 2 días después de la compra"}]'::jsonb,
    79000,
    59900,
    '2026-11-01T05:00:00Z',
    115,
    '{"src": "/objetos/strange-man.jpg", "stageFit": "contain", "alt": "Vela Strange Man con su tapa de madera y la etiqueta de LUMINNI al frente, sobre una tela a rayas blancas y negras, con piedras de río, sal marina y madera de deriva"}'::jsonb,
    '[{"src": "/objetos/strange-man-perfil.jpg", "stageFit": "contain", "alt": "La vela Strange Man de perfil, sin tapa: la cera verde salvia en el vaso de vidrio y la flor de cera lila encima"}, {"src": "/objetos/strange-man-cenital.jpg", "stageFit": "contain", "alt": "La vela Strange Man desde arriba: la flor de cera lila sobre la tela a rayas, entre piedras negras, sal marina y madera de deriva"}]'::jsonb,
    '#4E6675'
  )
on conflict (slug) do update set
  collection_slug = excluded.collection_slug, index = excluded.index,
  name = excluded.name, display_top = excluded.display_top,
  display_em = excluded.display_em, alias = excluded.alias,
  inspiration = excluded.inspiration, quote = excluded.quote,
  scent = excluded.scent, scent_description = excluded.scent_description,
  notes = excluded.notes, story = excluded.story,
  object_specs = excluded.object_specs, price_cop = excluded.price_cop,
  sale_price_cop = excluded.sale_price_cop, sale_until = excluded.sale_until,
  weight_g = excluded.weight_g, image = excluded.image,
  gallery = excluded.gallery, tint = excluded.tint, active = true,
  updated_at = now();

alter table public.products
  alter column image set not null,
  alter column weight_g set not null;
