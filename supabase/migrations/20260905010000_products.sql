-- Registro de catálogo: colecciones y productos, con sus precios reales.
--
-- Esto es la capa de registro/backoffice, no la fuente que renderiza el
-- sitio. El sitio sigue generándose desde src/lib/collections.ts a
-- propósito (ver el comentario de cabecera de ese archivo) — cambiar eso
-- sería reescribir cómo se sirven las páginas, no "configurar la base de
-- datos". Esta tabla existe para tener el catálogo y los precios como
-- datos consultables: reportes, futuras herramientas de administración, o
-- una migración a contenido dinámico el día que haga falta.
--
-- Mantener sincronizada con collections.ts es, por ahora, manual.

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

alter table public.collections enable row level security;
alter table public.products enable row level security;
-- Sin policies, a propósito: solo la service-role key (server-only, nunca
-- en el navegador) puede leer o escribir. Igual que orders y subscribers.

-- --------------------------------------------------------------------
-- Semilla: el catálogo real tal como está publicado en collections.ts
-- --------------------------------------------------------------------

insert into public.collections
  (slug, name, year, number, status, theme, title_top, title_em, intro, accent)
values
  ('halloween-2026', 'HALLOWEEN', 2026, '01', 'current', 'obsidian',
   'La noche tiene', 'cuatro historias.',
   'Cuatro personajes. Cuatro fragancias. Una noche interminable.',
   '#BB603B'),
  ('christmas-2026', 'CHRISTMAS', 2026, '02', 'upcoming', 'christmas',
   'Un mundo está', 'tomando forma.',
   'Una casa que se enciende de fiesta. Canela, pino y luces encendidas hasta el amanecer. Fragmentos de la próxima colección.',
   '#6F2F20')
on conflict (slug) do nothing;

insert into public.products
  (slug, collection_slug, index, name, display_top, display_em, alias,
   inspiration, quote, scent, scent_description, notes, story, object_specs,
   price_cop, tint)
values
  (
    'pumpkin-king', 'halloween-2026', 1, 'Pumpkin King', 'Pumpkin', 'King',
    'El Rey Calabaza',
    'Inspirado en la figura del rey esquelético de Halloween.',
    'Él reina donde el otoño nunca termina.',
    'Reinado de otoño',
    'Calabaza especiada con canela, nuez moscada y clavo, envuelta en una crema de mantequilla espesa que la vuelve postre, sobre un fondo largo de vainilla y ámbar.',
    '{"salida": "Canela, nuez moscada, clavo", "corazon": "Calabaza especiada, crema de mantequilla", "fondo": "Ámbar, vainilla"}',
    array[
      'Lleva siglos siendo el mismo rostro tallado, la misma corona que no es corona, el mismo desfile de calabazas y huesos que se repite cada otoño sin falta. Es bueno en lo que hace —tal vez el mejor que ha existido— y aun así, cada año, algo en él se pregunta si el miedo es lo único que sabe ofrecer.',
      'Camina entre árboles secos con las manos cruzadas detrás de la espalda, componiendo discursos que nunca llegará a dar, preguntándose qué se sentiría gobernar algo distinto. Nadie lo ha visto dudar. Todos lo han visto solo.'
    ],
    '[{"label":"Elaboración","value":"Vertida a mano en lotes pequeños"},{"label":"Cera","value":"Cera de soya 100%"},{"label":"Peso","value":"147 g"},{"label":"Duración","value":"28 – 32 horas"},{"label":"Pabilo","value":"Algodón, sin plomo"},{"label":"Recipiente","value":"Esculpido, reutilizable"}]',
    79000, '#BB603B'
  ),
  (
    'the-lost-bride', 'halloween-2026', 2, 'The Lost Bride', 'The Lost', 'Bride',
    'La Novia Perdida',
    'Inspirado en la novia fallecida que espera su boda.',
    'Dejó las luces encendidas por alguien que nunca llegó.',
    'Ramo marchito',
    'Un ramo de rosas con violeta y tallo verde que alguien dejó junto a una copa olvidada: cereza negra y vino tinto lo van tiñendo por dentro, hasta que solo quedan pachulí y vainilla.',
    '{"salida": "Rosa, violeta, tallo verde", "corazon": "Cereza negra, vino tinto", "fondo": "Pachulí, vainilla"}',
    array[
      'El vestido nunca llegó a estrenarse del todo: quedó a medio abrochar la noche en que todo se detuvo. Desde entonces camina los mismos senderos con el ramo que ya no puede marchitarse más de lo que está, practicando votos que ya nadie escuchará.',
      'No llora. Hace tiempo que superó el llanto. Lo que queda es una costumbre: peinar el velo, enderezar la espalda, y caminar hacia un altar que solo existe en su memoria, con la fe intacta de quien no sabe —o no quiere saber— que la ceremonia ya terminó hace mucho.'
    ],
    '[{"label":"Elaboración","value":"Vertida a mano en lotes pequeños"},{"label":"Cera","value":"Cera de soya 100%"},{"label":"Peso","value":"147 g"},{"label":"Duración","value":"28 – 32 horas"},{"label":"Pabilo","value":"Algodón, sin plomo"},{"label":"Recipiente","value":"Esculpido, reutilizable"}]',
    79000, '#8E4F5A'
  ),
  (
    'the-lonely-creature', 'halloween-2026', 3, 'The Lonely Creature', 'The Lonely', 'Creature',
    'La Criatura Solitaria',
    'Inspirado en la criatura con tijeras en vez de manos.',
    'Aprendió a reconocer los pasos que nunca regresan.',
    'Jardín abandonado',
    'Una hoguera que alguien encendió en el jardín y nadie apagó: humo de leña y brasa sobre madera quemada, con cedro y un ámbar ahumado que se queda en la ropa.',
    '{"salida": "Humo de leña", "corazon": "Brasa, madera quemada", "fondo": "Cedro, ámbar ahumado"}',
    array[
      'Quedó a medio terminar: tijeras donde deberían ir dedos, una mirada que aprendió a mirar antes de aprender a hablar. Vive solo, al borde de un jardín que él mismo esculpe en formas imposibles —criaturas de arbusto que parecen a punto de moverse—, porque es lo único que sus manos saben hacer sin romper nada.',
      'Nunca ha sostenido una taza. Nunca ha tomado una mano sin dejar marca. Aun así, cada tarde, corta una rosa perfecta y la deja donde alguien pueda encontrarla, sin firma, sin quedarse a ver si la recogen.'
    ],
    '[{"label":"Elaboración","value":"Vertida a mano en lotes pequeños"},{"label":"Cera","value":"Cera de soya 100%"},{"label":"Peso","value":"147 g"},{"label":"Duración","value":"28 – 32 horas"},{"label":"Pabilo","value":"Algodón, sin plomo"},{"label":"Recipiente","value":"Esculpido, reutilizable"}]',
    79000, '#6F7A63'
  ),
  (
    'strange-man', 'halloween-2026', 4, 'Strange Man', 'Strange', 'Man',
    'El Hombre Extraño',
    'Inspirado en el espíritu caótico que se cuela entre los mundos.',
    'Nadie sabe adónde va cuando se apaga la vela.',
    'Marea errática',
    'Sal marina y ozono sobre un mar oscuro, con algas y madera arrastrada por la corriente, cerrando en ámbar y almizcle. Huele a intemperie, no a perfume.',
    '{"salida": "Sal marina, ozono", "corazon": "Algas, madera de deriva", "fondo": "Ámbar, almizcle"}',
    array[
      'Aparece cuando el silencio dura demasiado. Nadie lo llama a propósito —simplemente ocurre, como una grieta que se abre cuando una casa se queda demasiado quieta—. Ofrece soluciones que nadie pidió, reordena lo que estaba en calma, y encuentra gracioso lo que a todos los demás les resulta inquietante.',
      'No sigue reglas porque ya rompió las que le tocaban seguir. Rayado, torcido, siempre a medio camino entre un chiste y una amenaza, desaparece tan rápido como llegó, dejando la casa distinta de como la encontró.'
    ],
    '[{"label":"Elaboración","value":"Vertida a mano en lotes pequeños"},{"label":"Cera","value":"Cera de soya 100%"},{"label":"Peso","value":"147 g"},{"label":"Duración","value":"28 – 32 horas"},{"label":"Pabilo","value":"Algodón, sin plomo"},{"label":"Recipiente","value":"Esculpido, reutilizable"}]',
    79000, '#4E6675'
  )
on conflict (slug) do nothing;
