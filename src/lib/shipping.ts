/**
 * Envío nacional para Colombia — Servientrega, "Mercancía Premier 1 a 6 kg".
 *
 * Tarifario oficial vigente desde 2026-08-01 (entregado por Luminni),
 * fila contado + normal + terrestre: el checkout siempre paga por
 * adelantado con Bold (no hay contraentrega) y no ofrece entrega same-day
 * ni transporte aéreo, así que esa es la única combinación que aplica.
 * El origen es el taller en Barranquilla (Atlántico) — la tabla de
 * Servientrega dice que la columna "nacional" es la tarifa base para
 * cualquier envío que no se origine en Bogotá.
 *
 * Se cobra por peso real (primer kilo + kilo adicional) más el sobreflete
 * (seguro de mercancía, 1% del valor declarado o su mínimo). Edita ZONES /
 * FREE_SHIPPING_THRESHOLD cuando cambie el contrato con la transportadora.
 */

export type ZoneId = "capital" | "zonal" | "nacional" | "territorial" | "especial";

export type Zone = {
  id: ZoneId;
  label: string;
  /** Días hábiles, mostrados como rango. */
  eta: string;
  /** Primer kilo, en COP. */
  kiloInicial: number;
  /** Cada kilo adicional, en COP. */
  kiloAdicional: number;
};

export const ZONES: Record<ZoneId, Zone> = {
  capital: {
    id: "capital",
    label: "Bogotá y Cundinamarca",
    eta: "1 – 2 días hábiles",
    kiloInicial: 16950,
    kiloAdicional: 4750,
  },
  zonal: {
    id: "zonal",
    label: "Atlántico",
    eta: "1 – 2 días hábiles",
    kiloInicial: 11500,
    kiloAdicional: 4400,
  },
  nacional: {
    id: "nacional",
    label: "Ciudades principales",
    eta: "2 – 4 días hábiles",
    kiloInicial: 17550,
    kiloAdicional: 4850,
  },
  territorial: {
    id: "territorial",
    label: "Resto del país",
    eta: "3 – 6 días hábiles",
    kiloInicial: 19500,
    kiloAdicional: 4950,
  },
  especial: {
    id: "especial",
    label: "Zonas de difícil acceso",
    eta: "6 – 10 días hábiles",
    kiloInicial: 34500,
    kiloAdicional: 12000,
  },
};

/** Subtotal en COP a partir del cual el envío va por cuenta de la casa. */
export const FREE_SHIPPING_THRESHOLD = 180000;

/**
 * Peso por vela: ~115 g de cera (products.weight_g en Supabase) + ~150 g
 * del frasco vacío. La caja/relleno suma un fijo por envío, no por vela.
 * Va fijo aquí porque la cotización también corre en el navegador, con
 * solo la cantidad de velas.
 */
const WAX_WEIGHT_G = 115;
const JAR_WEIGHT_G = 150;
const PACKAGING_WEIGHT_G = 100;

/**
 * Sobreflete de Servientrega: 1% del valor declarado, sobre un mínimo que
 * sube en las zonas de difícil acceso ("trayectos especiales").
 */
const SOBREFLETE_RATE = 0.01;
const MIN_DECLARED_VALUE = 80000;
const MIN_DECLARED_VALUE_ESPECIAL = 150000;

export type Department = {
  code: string;
  name: string;
  zone: ZoneId;
  /** Destinos principales, para el campo de ciudad. */
  cities: string[];
};

export const DEPARTMENTS: Department[] = [
  {
    code: "DC",
    name: "Bogotá D.C.",
    zone: "capital",
    cities: ["Bogotá"],
  },
  {
    code: "CUN",
    name: "Cundinamarca",
    zone: "capital",
    cities: [
      "Chía",
      "Cajicá",
      "Zipaquirá",
      "Soacha",
      "Fusagasugá",
      "Girardot",
      "Facatativá",
      "Mosquera",
      "Madrid",
      "La Calera",
    ],
  },
  {
    code: "ANT",
    name: "Antioquia",
    zone: "nacional",
    cities: [
      "Medellín",
      "Envigado",
      "Sabaneta",
      "Itagüí",
      "Bello",
      "Rionegro",
      "Apartadó",
    ],
  },
  {
    code: "VAC",
    name: "Valle del Cauca",
    zone: "nacional",
    cities: [
      "Cali",
      "Palmira",
      "Buga",
      "Tuluá",
      "Cartago",
      "Jamundí",
      "Buenaventura",
    ],
  },
  {
    code: "ATL",
    name: "Atlántico",
    zone: "zonal",
    cities: ["Barranquilla", "Soledad", "Puerto Colombia", "Malambo"],
  },
  {
    code: "SAN",
    name: "Santander",
    zone: "nacional",
    cities: [
      "Bucaramanga",
      "Floridablanca",
      "Girón",
      "Piedecuesta",
      "Barrancabermeja",
      "San Gil",
    ],
  },
  {
    code: "RIS",
    name: "Risaralda",
    zone: "nacional",
    cities: ["Pereira", "Dosquebradas", "Santa Rosa de Cabal"],
  },
  {
    code: "CAL",
    name: "Caldas",
    zone: "nacional",
    cities: ["Manizales", "Villamaría", "La Dorada"],
  },
  {
    code: "QUI",
    name: "Quindío",
    zone: "nacional",
    cities: ["Armenia", "Calarcá", "Montenegro", "Salento"],
  },
  {
    code: "BOL",
    name: "Bolívar",
    zone: "nacional",
    cities: ["Cartagena", "Magangué", "Turbaco"],
  },
  {
    code: "TOL",
    name: "Tolima",
    zone: "nacional",
    cities: ["Ibagué", "Espinal", "Melgar", "Honda"],
  },
  {
    code: "HUI",
    name: "Huila",
    zone: "territorial",
    cities: ["Neiva", "Pitalito", "Garzón", "La Plata"],
  },
  {
    code: "MET",
    name: "Meta",
    zone: "territorial",
    cities: ["Villavicencio", "Acacías", "Granada"],
  },
  {
    code: "BOY",
    name: "Boyacá",
    zone: "territorial",
    cities: ["Tunja", "Duitama", "Sogamoso", "Chiquinquirá", "Villa de Leyva"],
  },
  {
    code: "NSA",
    name: "Norte de Santander",
    zone: "territorial",
    cities: ["Cúcuta", "Ocaña", "Pamplona", "Villa del Rosario"],
  },
  {
    code: "CAU",
    name: "Cauca",
    zone: "territorial",
    cities: ["Popayán", "Santander de Quilichao", "Puerto Tejada"],
  },
  {
    code: "NAR",
    name: "Nariño",
    zone: "territorial",
    cities: ["Pasto", "Ipiales", "Tumaco", "Túquerres"],
  },
  {
    code: "MAG",
    name: "Magdalena",
    zone: "territorial",
    cities: ["Santa Marta", "Ciénaga", "El Banco"],
  },
  {
    code: "CES",
    name: "Cesar",
    zone: "territorial",
    cities: ["Valledupar", "Aguachica", "Bosconia"],
  },
  {
    code: "COR",
    name: "Córdoba",
    zone: "territorial",
    cities: ["Montería", "Cereté", "Sahagún", "Lorica"],
  },
  {
    code: "SUC",
    name: "Sucre",
    zone: "territorial",
    cities: ["Sincelejo", "Corozal", "Sincé"],
  },
  {
    code: "LAG",
    name: "La Guajira",
    zone: "territorial",
    cities: ["Riohacha", "Maicao", "Uribia"],
  },
  {
    code: "CAQ",
    name: "Caquetá",
    zone: "territorial",
    cities: ["Florencia", "San Vicente del Caguán"],
  },
  {
    code: "CAS",
    name: "Casanare",
    zone: "territorial",
    cities: ["Yopal", "Aguazul", "Villanueva"],
  },
  {
    code: "ARA",
    name: "Arauca",
    zone: "especial",
    cities: ["Arauca", "Saravena", "Tame"],
  },
  {
    code: "PUT",
    name: "Putumayo",
    zone: "especial",
    cities: ["Mocoa", "Puerto Asís", "Orito"],
  },
  {
    code: "CHO",
    name: "Chocó",
    zone: "especial",
    cities: ["Quibdó", "Istmina", "Nuquí"],
  },
  {
    code: "SAP",
    name: "San Andrés y Providencia",
    zone: "especial",
    cities: ["San Andrés", "Providencia"],
  },
  {
    code: "AMA",
    name: "Amazonas",
    zone: "especial",
    cities: ["Leticia", "Puerto Nariño"],
  },
  {
    code: "GUA",
    name: "Guainía",
    zone: "especial",
    cities: ["Inírida"],
  },
  {
    code: "GUV",
    name: "Guaviare",
    zone: "especial",
    cities: ["San José del Guaviare"],
  },
  {
    code: "VAU",
    name: "Vaupés",
    zone: "especial",
    cities: ["Mitú"],
  },
  {
    code: "VID",
    name: "Vichada",
    zone: "especial",
    cities: ["Puerto Carreño"],
  },
];

export function getDepartment(code: string): Department | undefined {
  return DEPARTMENTS.find((d) => d.code === code);
}

/** Kilos por envío: cera + frasco de cada vela, más el empaque fijo. */
function packageWeightKg(totalQty: number): number {
  return ((WAX_WEIGHT_G + JAR_WEIGHT_G) * Math.max(1, totalQty) + PACKAGING_WEIGHT_G) / 1000;
}

/**
 * Primer kilo + kilo adicional × cada kilo extra (redondeando hacia arriba,
 * como factura Servientrega). El tarifario cubre 1–6 kg; más allá de eso
 * esto extrapola con el mismo kilo adicional — para pedidos grandes que
 * superen las 6 velas por varias líneas conviene confirmar la tarifa real.
 */
function freightCost(zone: Zone, weightKg: number): number {
  const billableKilos = Math.max(1, Math.ceil(weightKg));
  return zone.kiloInicial + zone.kiloAdicional * (billableKilos - 1);
}

/** Seguro de mercancía: 1% del valor declarado, sobre el mínimo de la zona. */
function sobreflete(zoneId: ZoneId, declaredValue: number): number {
  const minimum = zoneId === "especial" ? MIN_DECLARED_VALUE_ESPECIAL : MIN_DECLARED_VALUE;
  return Math.round(SOBREFLETE_RATE * Math.max(declaredValue, minimum));
}

export type ShippingQuote = {
  zone: Zone;
  department: Department;
  /** Lo que el cliente paga de verdad. 0 cuando se alcanza el umbral. */
  cost: number;
  free: boolean;
  /** Cuánto falta para envío gratis. 0 si ya se alcanzó. */
  missingForFree: number;
};

export function quoteShipping(
  departmentCode: string,
  subtotal: number,
  totalQty: number,
): ShippingQuote | null {
  const department = getDepartment(departmentCode);
  if (!department) return null;

  const zone = ZONES[department.zone];
  const free = subtotal >= FREE_SHIPPING_THRESHOLD;
  const weightKg = packageWeightKg(totalQty);
  const cost = free ? 0 : freightCost(zone, weightKg) + sobreflete(zone.id, subtotal);

  return {
    zone,
    department,
    cost,
    free,
    missingForFree: free ? 0 : FREE_SHIPPING_THRESHOLD - subtotal,
  };
}

/** Tarifa más baja publicada (1 vela, zona más barata), para "envío desde $X". */
export function lowestRate(): number {
  const weightKg = packageWeightKg(1);
  return Math.min(
    ...Object.values(ZONES).map((z) => freightCost(z, weightKg) + sobreflete(z.id, 0)),
  );
}
