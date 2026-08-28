/**
 * Envío nacional para Colombia.
 *
 * Las tarifas son por zona y se cotizan antes del checkout, nunca después.
 * Edita ZONE_RATES / FREE_SHIPPING_THRESHOLD cuando cambie el contrato con
 * la transportadora.
 */

export type ZoneId = "capital" | "principal" | "national" | "remote";

export type Zone = {
  id: ZoneId;
  label: string;
  /** Costo en COP. */
  rate: number;
  /** Días hábiles, mostrados como rango. */
  eta: string;
};

export const ZONES: Record<ZoneId, Zone> = {
  capital: {
    id: "capital",
    label: "Bogotá y Cundinamarca",
    rate: 12000,
    eta: "1 – 2 días hábiles",
  },
  principal: {
    id: "principal",
    label: "Ciudades principales",
    rate: 16000,
    eta: "2 – 4 días hábiles",
  },
  national: {
    id: "national",
    label: "Resto del país",
    rate: 22000,
    eta: "3 – 6 días hábiles",
  },
  remote: {
    id: "remote",
    label: "Zonas de difícil acceso",
    rate: 34000,
    eta: "6 – 10 días hábiles",
  },
};

/** Subtotal en COP a partir del cual el envío va por cuenta de la casa. */
export const FREE_SHIPPING_THRESHOLD = 180000;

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
    zone: "principal",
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
    zone: "principal",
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
    zone: "principal",
    cities: ["Barranquilla", "Soledad", "Puerto Colombia", "Malambo"],
  },
  {
    code: "SAN",
    name: "Santander",
    zone: "principal",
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
    zone: "principal",
    cities: ["Pereira", "Dosquebradas", "Santa Rosa de Cabal"],
  },
  {
    code: "CAL",
    name: "Caldas",
    zone: "principal",
    cities: ["Manizales", "Villamaría", "La Dorada"],
  },
  {
    code: "QUI",
    name: "Quindío",
    zone: "principal",
    cities: ["Armenia", "Calarcá", "Montenegro", "Salento"],
  },
  {
    code: "BOL",
    name: "Bolívar",
    zone: "principal",
    cities: ["Cartagena", "Magangué", "Turbaco"],
  },
  {
    code: "TOL",
    name: "Tolima",
    zone: "principal",
    cities: ["Ibagué", "Espinal", "Melgar", "Honda"],
  },
  {
    code: "HUI",
    name: "Huila",
    zone: "national",
    cities: ["Neiva", "Pitalito", "Garzón", "La Plata"],
  },
  {
    code: "MET",
    name: "Meta",
    zone: "national",
    cities: ["Villavicencio", "Acacías", "Granada"],
  },
  {
    code: "BOY",
    name: "Boyacá",
    zone: "national",
    cities: ["Tunja", "Duitama", "Sogamoso", "Chiquinquirá", "Villa de Leyva"],
  },
  {
    code: "NSA",
    name: "Norte de Santander",
    zone: "national",
    cities: ["Cúcuta", "Ocaña", "Pamplona", "Villa del Rosario"],
  },
  {
    code: "CAU",
    name: "Cauca",
    zone: "national",
    cities: ["Popayán", "Santander de Quilichao", "Puerto Tejada"],
  },
  {
    code: "NAR",
    name: "Nariño",
    zone: "national",
    cities: ["Pasto", "Ipiales", "Tumaco", "Túquerres"],
  },
  {
    code: "MAG",
    name: "Magdalena",
    zone: "national",
    cities: ["Santa Marta", "Ciénaga", "El Banco"],
  },
  {
    code: "CES",
    name: "Cesar",
    zone: "national",
    cities: ["Valledupar", "Aguachica", "Bosconia"],
  },
  {
    code: "COR",
    name: "Córdoba",
    zone: "national",
    cities: ["Montería", "Cereté", "Sahagún", "Lorica"],
  },
  {
    code: "SUC",
    name: "Sucre",
    zone: "national",
    cities: ["Sincelejo", "Corozal", "Sincé"],
  },
  {
    code: "LAG",
    name: "La Guajira",
    zone: "national",
    cities: ["Riohacha", "Maicao", "Uribia"],
  },
  {
    code: "CAQ",
    name: "Caquetá",
    zone: "national",
    cities: ["Florencia", "San Vicente del Caguán"],
  },
  {
    code: "CAS",
    name: "Casanare",
    zone: "national",
    cities: ["Yopal", "Aguazul", "Villanueva"],
  },
  {
    code: "ARA",
    name: "Arauca",
    zone: "remote",
    cities: ["Arauca", "Saravena", "Tame"],
  },
  {
    code: "PUT",
    name: "Putumayo",
    zone: "remote",
    cities: ["Mocoa", "Puerto Asís", "Orito"],
  },
  {
    code: "CHO",
    name: "Chocó",
    zone: "remote",
    cities: ["Quibdó", "Istmina", "Nuquí"],
  },
  {
    code: "SAP",
    name: "San Andrés y Providencia",
    zone: "remote",
    cities: ["San Andrés", "Providencia"],
  },
  {
    code: "AMA",
    name: "Amazonas",
    zone: "remote",
    cities: ["Leticia", "Puerto Nariño"],
  },
  {
    code: "GUA",
    name: "Guainía",
    zone: "remote",
    cities: ["Inírida"],
  },
  {
    code: "GUV",
    name: "Guaviare",
    zone: "remote",
    cities: ["San José del Guaviare"],
  },
  {
    code: "VAU",
    name: "Vaupés",
    zone: "remote",
    cities: ["Mitú"],
  },
  {
    code: "VID",
    name: "Vichada",
    zone: "remote",
    cities: ["Puerto Carreño"],
  },
];

export function getDepartment(code: string): Department | undefined {
  return DEPARTMENTS.find((d) => d.code === code);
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
): ShippingQuote | null {
  const department = getDepartment(departmentCode);
  if (!department) return null;
  const zone = ZONES[department.zone];
  const free = subtotal >= FREE_SHIPPING_THRESHOLD;
  return {
    zone,
    department,
    cost: free ? 0 : zone.rate,
    free,
    missingForFree: free ? 0 : FREE_SHIPPING_THRESHOLD - subtotal,
  };
}

/** Tarifa más baja publicada, para la línea "envío desde $X". */
export function lowestRate(): number {
  return Math.min(...Object.values(ZONES).map((z) => z.rate));
}
