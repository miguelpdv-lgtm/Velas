/**
 * LUMINNI — sistema de contenido.
 *
 * Todo el sitio se genera desde este archivo. Una colección nueva es una
 * entrada nueva en `collections`; cada página, ruta, numeración y color de
 * acento sale de aquí. Nada de Halloween está escrito en la interfaz.
 *
 * Los nombres de producto se mantienen en inglés (son los nombres del
 * personaje); todo lo demás va en español.
 */

export type ObjectSpec = {
  label: string;
  value: string;
};

/** Una fotografía del catálogo. Todas locales, en /public. */
export type Media = {
  src: string;
  /** object-position. Dónde queda el motivo al recortar. Ej: "58% center". */
  focus?: string;
  /** Filtro CSS opcional, para acercar la foto al tono de la colección. */
  filter?: string;
  /**
   * Cómo se enseña **en el escenario de su página de producto**, y solo
   * ahí: en la rejilla, el índice y el carrito la foto siempre recorta,
   * porque esos huecos son de proporción fija y un `contain` solo mete
   * franjas vacías.
   *
   * Por defecto recorta. `contain` la enseña entera, que es lo que
   * necesitan las fotografías cuadradas: la franja apaisada del escenario
   * se comía medio objeto.
   */
  stageFit?: "cover" | "contain";
  alt: string;
  /**
   * La cera negra y el signo de interrogación son un recurso de diseño, no
   * el objeto real: nadie va a recibir una vela negra por correo. Marcar
   * `preview` pone un sello "Próximamente" sobre la foto para que quede
   * claro que es un adelanto, no el producto — se quita en cuanto exista
   * la fotografía real de la vela terminada.
   */
  preview?: boolean;
  /**
   * Variante vertical, para cuando el hueco es más alto que ancho. No es
   * un recorte: es la misma escena recompuesta, porque en un móvil el
   * encuadre apaisado deja el motivo cortado por los lados. Solo la usa la
   * portada, y solo si está; sin ella se recorta la apaisada como siempre.
   */
  portrait?: { src: string; focus?: string };
};

export type Product = {
  /** Slug de URL, único en todo el catálogo. */
  slug: string;
  /** Posición dentro de su colección. Alimenta el "01 / 04". */
  index: number;
  name: string;
  /** El nombre partido en dos líneas: la segunda va en itálica. */
  display: { top: string; em: string };
  /** El nombre del personaje en español, entre comillas. */
  alias: string;
  /** De dónde viene el personaje. */
  inspiration: string;
  /** La frase del personaje. Su razón de existir. */
  quote: string;
  /** Nombre de la fragancia. */
  scent: string;
  /** Descripción olfativa. */
  scentDescription: string;
  notes: { salida: string; corazon: string; fondo: string };
  /** El relato del personaje. */
  story: string[];
  object: ObjectSpec[];
  priceCOP: number;
  /** La fotografía del personaje. Abre la página, a sangre. */
  image: Media;
  /**
   * Las demás vistas de la vela, bajo la principal. Vacío mientras el
   * personaje siga por desbloquear: del render en cera negra no hay más
   * ángulos que enseñar.
   */
  gallery?: Media[];
  /** Tinte del personaje: tiñe halos, fondos y acentos de su página. */
  tint: string;
};

/** Valores válidos de data-theme — ver [data-theme="..."] en globals.css. */
export type ThemeId = "obsidian" | "dusk" | "bone" | "clay" | "ember" | "christmas";

/** Temas de fondo oscuro — el resto (bone, clay, christmas) es de fondo claro. */
const DARK_THEMES: ThemeId[] = ["obsidian", "dusk", "ember"];

/** La navbar necesita saber esto para el texto sin fondo, antes del scroll. */
export function isDarkTheme(theme: ThemeId): boolean {
  return DARK_THEMES.includes(theme);
}

export type Collection = {
  slug: string;
  /** "HALLOWEEN" */
  name: string;
  year: number;
  /** Número de la colección en el archivo de LUMINNI: 01, 02, 03... */
  number: string;
  status: "current" | "upcoming" | "archive";
  /**
   * data-theme del hero, el detalle, sus productos y su StoryBand. Cada
   * colección elige su propio ánimo — Halloween es oscura a propósito, pero
   * eso no debería quedarse fijo cuando la colección cambie (Christmas,
   * y lo que venga después, atemporal, puede ser mucho más clara).
   */
  theme: ThemeId;
  /** Titular editorial, partido en dos líneas. */
  title: { top: string; em: string };
  intro: string;
  /** Color de acento. Cambia por colección; los neutros nunca. */
  accent: string;
  /** Imagen de portada: hero, índice de colecciones y teaser. */
  cover: Media;
  products: Product[];
};

export const BRAND = {
  name: "LUMINNI",
  tagline: "Objetos de otros mundos.",
  manifesto: [
    "LUMINNI crea velas inspiradas en personajes, lugares, recuerdos e historias.",
    "Cada colección abre un mundo nuevo. Cada llama cuenta una historia.",
  ],
  instagram: "https://instagram.com/luminni.co",
  tiktok: "https://tiktok.com/@luminni.co",
  email: "hola@luminni.co",
  city: "Colombia",
} as const;

const OBJETO: ObjectSpec[] = [
  { label: "Elaboración", value: "Vertida a mano en lotes pequeños" },
  { label: "Cera", value: "Cera de soya 100%" },
  { label: "Peso", value: "147 g" },
  { label: "Duración", value: "28 – 32 horas" },
  { label: "Pabilo", value: "Algodón, sin plomo" },
  { label: "Recipiente", value: "Vidrio transparente, reutilizable" },
  { label: "Despacho", value: "Aprox. 2 días después de la compra" },
];

const PRECIO = 79000;

/**
 * Las fotografías reales se tomaron sobre fondo gris de estudio, y en una
 * página obsidiana entraban como un fogonazo: el bloque claro cortaba la
 * lectura y no se parecía a nada del resto del sitio.
 *
 * Esto no reencuadra ni retoca la foto, solo la baja de luz y la empuja
 * hacia el hueso (#E9E4DA) y el ámbar de la marca. Los valores están
 * medidos contra el teaser en cera negra que tienen al lado en la rejilla
 * de la portada: con menos, la foto seguía saltando; con más, el gris del
 * fondo se emborrona en marrón y se pierde la luz de estudio.
 *
 * Las velas sin revelar no lo llevan: su render ya nace oscuro.
 */
const LUZ_ESTUDIO =
  "brightness(0.68) contrast(1.16) saturate(0.72) sepia(0.24)";

const halloween2026: Collection = {
  slug: "halloween-2026",
  name: "HALLOWEEN",
  year: 2026,
  number: "01",
  status: "current",
  theme: "obsidian",
  title: { top: "La noche tiene", em: "cuatro historias." },
  intro:
    "Cuatro personajes. Cuatro fragancias. Una noche interminable.",
  accent: "#BB603B",
  // La foto está compuesta con la vela a la derecha y la mitad izquierda
  // vacía: ahí es donde `.hero-overlay` oscurece hasta 0.92 y donde va el
  // texto de la portada. El 74% mantiene la vela en su sitio en el hero y
  // la centra en la tarjeta cuadrada del índice de colecciones.
  cover: {
    src: "/colecciones/halloween-2026.jpg",
    focus: "74% center",
    alt: "La vela Pumpkin King encendida en la oscuridad: la llama ilumina la calabaza naranja y los murciélagos de cera negra sobre la crema blanca, y deja leer la etiqueta de LUMINNI",
    portrait: { src: "/colecciones/halloween-2026-vertical.jpg" },
  },
  products: [
    {
      slug: "pumpkin-king",
      index: 1,
      name: "Pumpkin King",
      display: { top: "Pumpkin", em: "King" },
      alias: "El Rey Calabaza",
      inspiration: "Inspirado en la figura del rey esquelético de Halloween.",
      quote: "Él reina donde el otoño nunca termina.",
      scent: "Reinado de otoño",
      scentDescription:
        "Calabaza especiada con canela, nuez moscada y clavo, envuelta en una crema de mantequilla espesa que la vuelve postre, sobre un fondo largo de vainilla y ámbar.",
      notes: {
        salida: "Canela, nuez moscada, clavo",
        corazon: "Calabaza especiada, crema de mantequilla",
        fondo: "Ámbar, vainilla",
      },
      story: [
        "Lleva siglos siendo el mismo rostro tallado, la misma corona que no es corona, el mismo desfile de calabazas y huesos que se repite cada otoño sin falta. Es bueno en lo que hace —tal vez el mejor que ha existido— y aun así, cada año, algo en él se pregunta si el miedo es lo único que sabe ofrecer.",
        "Camina entre árboles secos con las manos cruzadas detrás de la espalda, componiendo discursos que nunca llegará a dar, preguntándose qué se sentiría gobernar algo distinto. Nadie lo ha visto dudar. Todos lo han visto solo.",
      ],
      object: OBJETO,
      priceCOP: PRECIO,
      image: {
        src: "/objetos/pumpkin-king.jpg",
        focus: "center 60%",
        stageFit: "contain",
        filter: LUZ_ESTUDIO,
        alt: "Vela Pumpkin King: vaso de vidrio transparente con cera ámbar, una corona de crema blanca, trozos de cera negra y una calabaza naranja tallada sobre el pabilo, con la etiqueta de LUMINNI al frente",
      },
      gallery: [
        {
          src: "/objetos/pumpkin-king-perfil.jpg",
          stageFit: "contain",
          filter: LUZ_ESTUDIO,
          alt: "La misma vela de perfil: se ven las capas dentro del vidrio, la cera ámbar del fondo, la crema blanca encima y los murciélagos de cera negra coronando",
        },
        {
          src: "/objetos/pumpkin-king-cenital.jpg",
          stageFit: "contain",
          filter: LUZ_ESTUDIO,
          alt: "La vela desde arriba: la calabaza naranja tallada entre dos murciélagos plateados, sobre la crema blanca",
        },
      ],
      tint: "#BB603B",
    },
    {
      slug: "the-lost-bride",
      index: 2,
      name: "The Lost Bride",
      display: { top: "The Lost", em: "Bride" },
      alias: "La Novia Perdida",
      inspiration: "Inspirado en la novia fallecida que espera su boda.",
      quote: "Dejó las luces encendidas por alguien que nunca llegó.",
      scent: "Ramo marchito",
      scentDescription:
        "Un ramo de rosas con violeta y tallo verde que alguien dejó junto a una copa olvidada: cereza negra y vino tinto lo van tiñendo por dentro, hasta que solo quedan pachulí y vainilla.",
      notes: {
        salida: "Rosa, violeta, tallo verde",
        corazon: "Cereza negra, vino tinto",
        fondo: "Pachulí, vainilla",
      },
      story: [
        "El vestido nunca llegó a estrenarse del todo: quedó a medio abrochar la noche en que todo se detuvo. Desde entonces camina los mismos senderos con el ramo que ya no puede marchitarse más de lo que está, practicando votos que ya nadie escuchará.",
        "No llora. Hace tiempo que superó el llanto. Lo que queda es una costumbre: peinar el velo, enderezar la espalda, y caminar hacia un altar que solo existe en su memoria, con la fe intacta de quien no sabe —o no quiere saber— que la ceremonia ya terminó hace mucho.",
      ],
      object: OBJETO,
      priceCOP: PRECIO,
      image: {
        src: "/objetos/the-lost-bride.jpg",
        alt: "Adelanto de la vela Lost Bride: se muestra en cera negra con un signo de interrogación porque el color y la decoración reales todavía no se revelan; esta foto no es el producto terminado",
        preview: true,
      },
      tint: "#8E4F5A",
    },
    {
      slug: "the-lonely-creature",
      index: 3,
      name: "The Lonely Creature",
      display: { top: "The Lonely", em: "Creature" },
      alias: "La Criatura Solitaria",
      inspiration: "Inspirado en la criatura con tijeras en vez de manos.",
      quote: "Aprendió a reconocer los pasos que nunca regresan.",
      scent: "Jardín abandonado",
      scentDescription:
        "Una hoguera que alguien encendió en el jardín y nadie apagó: humo de leña y brasa sobre madera quemada, con cedro y un ámbar ahumado que se queda en la ropa.",
      notes: {
        salida: "Humo de leña",
        corazon: "Brasa, madera quemada",
        fondo: "Cedro, ámbar ahumado",
      },
      story: [
        "Quedó a medio terminar: tijeras donde deberían ir dedos, una mirada que aprendió a mirar antes de aprender a hablar. Vive solo, al borde de un jardín que él mismo esculpe en formas imposibles —criaturas de arbusto que parecen a punto de moverse—, porque es lo único que sus manos saben hacer sin romper nada.",
        "Nunca ha sostenido una taza. Nunca ha tomado una mano sin dejar marca. Aun así, cada tarde, corta una rosa perfecta y la deja donde alguien pueda encontrarla, sin firma, sin quedarse a ver si la recogen.",
      ],
      object: OBJETO,
      priceCOP: PRECIO,
      image: {
        src: "/objetos/the-lonely-creature.jpg",
        alt: "Adelanto de la vela Lonely Creature: se muestra en cera negra con un signo de interrogación porque el color y la decoración reales todavía no se revelan; esta foto no es el producto terminado",
        preview: true,
      },
      tint: "#6F7A63",
    },
    {
      slug: "strange-man",
      index: 4,
      name: "Strange Man",
      display: { top: "Strange", em: "Man" },
      alias: "El Hombre Extraño",
      inspiration:
        "Inspirado en el espíritu caótico que se cuela entre los mundos.",
      quote: "Nadie sabe adónde va cuando se apaga la vela.",
      scent: "Marea errática",
      scentDescription:
        "Sal marina y ozono sobre un mar oscuro, con algas y madera arrastrada por la corriente, cerrando en ámbar y almizcle. Huele a intemperie, no a perfume.",
      notes: {
        salida: "Sal marina, ozono",
        corazon: "Algas, madera de deriva",
        fondo: "Ámbar, almizcle",
      },
      story: [
        "Aparece cuando el silencio dura demasiado. Nadie lo llama a propósito —simplemente ocurre, como una grieta que se abre cuando una casa se queda demasiado quieta—. Ofrece soluciones que nadie pidió, reordena lo que estaba en calma, y encuentra gracioso lo que a todos los demás les resulta inquietante.",
        "No sigue reglas porque ya rompió las que le tocaban seguir. Rayado, torcido, siempre a medio camino entre un chiste y una amenaza, desaparece tan rápido como llegó, dejando la casa distinta de como la encontró.",
      ],
      object: OBJETO,
      priceCOP: PRECIO,
      image: {
        src: "/objetos/strange-man.jpg",
        alt: "Adelanto de la vela Strange Man: se muestra en cera negra con un signo de interrogación porque el color y la decoración reales todavía no se revelan; esta foto no es el producto terminado",
        preview: true,
      },
      tint: "#4E6675",
    },
  ],
};

const christmas2026: Collection = {
  slug: "christmas-2026",
  name: "CHRISTMAS",
  year: 2026,
  number: "02",
  status: "upcoming",
  theme: "christmas",
  title: { top: "Un mundo está", em: "tomando forma." },
  intro:
    "Una casa que se enciende de fiesta. Canela, pino y luces encendidas hasta el amanecer. Fragmentos de la próxima colección.",
  accent: "#6F2F20",
  cover: {
    src: "/colecciones/christmas-2026.jpg",
    alt: "Un vistazo velado a la próxima colección: ramas de pino y luces cálidas fuera de foco",
  },
  products: [],
};

export const collections: Collection[] = [halloween2026, christmas2026];

/* ------------------------------------------------------------------ */
/* Accesores                                                           */
/* ------------------------------------------------------------------ */

export function getCurrentCollection(): Collection {
  return collections.find((c) => c.status === "current") ?? collections[0];
}

export function getUpcomingCollection(): Collection | undefined {
  return collections.find((c) => c.status === "upcoming");
}

export function getCollection(slug: string): Collection | undefined {
  return collections.find((c) => c.slug === slug);
}

export type LocatedProduct = {
  product: Product;
  collection: Collection;
  /** "HALLOWEEN · 01 / 04" */
  ref: string;
  /** "01 / 04" */
  position: string;
  prev: Product;
  next: Product;
};

export function locateProduct(slug: string): LocatedProduct | undefined {
  for (const collection of collections) {
    const i = collection.products.findIndex((p) => p.slug === slug);
    if (i === -1) continue;
    const list = collection.products;
    return {
      product: list[i],
      collection,
      ref: `${collection.name} · ${pad(list[i].index)} / ${pad(list.length)}`,
      position: `${pad(list[i].index)} / ${pad(list.length)}`,
      prev: list[(i - 1 + list.length) % list.length],
      next: list[(i + 1) % list.length],
    };
  }
  return undefined;
}

export function allProducts(): { product: Product; collection: Collection }[] {
  return collections.flatMap((collection) =>
    collection.products.map((product) => ({ product, collection })),
  );
}

export function findProduct(slug: string) {
  return allProducts().find((entry) => entry.product.slug === slug);
}

/** 1 -> "01". La numeración es parte de la identidad, así que vive aquí. */
export function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** "HALLOWEEN · 2026" */
export function collectionLabel(c: Collection): string {
  return `${c.name} · ${c.year}`;
}

/** "HALLOWEEN · 01" */
export function productRef(c: Collection, p: Product): string {
  return `${c.name} · ${pad(p.index)}`;
}
