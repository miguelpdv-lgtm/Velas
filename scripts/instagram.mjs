#!/usr/bin/env node
/**
 * Genera el calendario editorial de Instagram en docs/instagram.html
 *
 *   node scripts/instagram.mjs
 *
 * Las imágenes salen de gpt-image-2 y viven en public/instagram/.
 * Los prompts que las produjeron están en docs/APIMART.md.
 *
 * Horarios en hora de Colombia (UTC-5). Martes y jueves por la tarde-noche,
 * sábado a media mañana: es cuando esta cuenta tiene delante a su público,
 * gente que mira el móvil fuera del trabajo.
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, dirname } from "node:path";

const POSTS = [
  {
    id: "01-apertura",
    fecha: "Martes 8 de septiembre",
    hora: "19:00",
    tipo: "Apertura",
    porque:
      "Abrir sin explicar nada. Solo el nombre y la promesa. Quien llegue no sabe qué se vende, y esa es exactamente la intención.",
    caption: `Objetos de otros mundos.

Velas de soya vertidas a mano en Colombia, con fragancias importadas.

Cuatro personajes. Cuatro fragancias. Una noche interminable.
Halloween 2026 · 31 de octubre

luminni.store`,
    tags: "#velasartesanales #velasdesoya #halloween2026 #velascolombia #decoracionhalloween #velasaromaticas #hechoamano #luminni",
  },
  {
    id: "02-atmosfera",
    fecha: "Jueves 10 de septiembre",
    hora: "12:30",
    tipo: "Atmósfera",
    porque:
      "Un respiro entre la apertura y los personajes. No vende: fija el registro. Es también el primer post que alguien puede guardar.",
    caption: `Una llama es una habitación pequeña.

Cera de soya 100%, pabilo de algodón, 28–32 horas de luz.
Vertida a mano en lotes pequeños.

Halloween 2026 · 31 de octubre
luminni.store`,
    tags: "#velasdesoya #velasartesanales #halloween2026 #ambiente #velasaromaticas #slowliving #velascolombia #luminni",
  },
  {
    id: "03-silueta-rey",
    fecha: "Sábado 12 de septiembre",
    hora: "11:00",
    tipo: "Personaje 01",
    porque:
      "El primer personaje, sin nombre. Lleva el emblema exacto de su etiqueta —lo que se ve en el feed es lo que llega en el frasco— y un signo de interrogación debajo. Que la gente lo adivine en comentarios es el objetivo del post.",
    caption: `El primero de cuatro.

Lleva siglos siendo el mismo rostro tallado, la misma corona que no es corona, el mismo desfile que se repite cada otoño sin falta. Es bueno en lo que hace. Y aun así, cada año, algo en él se pregunta si el miedo es lo único que sabe ofrecer.

Nadie lo ha visto dudar. Todos lo han visto solo.

¿Sabes quién es? 👇

Halloween 2026 · 01 / 04`,
    tags: "#halloween2026 #velasartesanales #velasdesoya #reycalabaza #halloweendecor #velastematicas #velascolombia #luminni",
  },
  {
    id: "04-cita-rey",
    fecha: "Martes 15 de septiembre",
    hora: "19:00",
    tipo: "Cita 01",
    porque:
      "Cierra el primer personaje con su frase. Formato tipográfico: es el que la gente comparte en historias.",
    caption: `Reinado de otoño.

Calabaza especiada con canela, nuez moscada y clavo, envuelta en una crema de mantequilla espesa que la vuelve postre, sobre un fondo largo de vainilla y ámbar.

El primero de los cuatro objetos de HALLOWEEN 2026.
147 g · 28–32 horas · fragancia importada

luminni.store`,
    tags: "#velasaromaticas #halloween2026 #calabaza #velasdesoya #velasartesanales #otoño #velascolombia #luminni",
  },
  {
    id: "05-silueta-novia",
    fecha: "Jueves 17 de septiembre",
    hora: "12:30",
    tipo: "Personaje 02",
    porque:
      "Segundo personaje, mismo tratamiento. A estas alturas el patrón ya se reconoce y la gente empieza a esperar el siguiente.",
    caption: `La segunda de cuatro.

Se vistió una vez y no se ha vuelto a cambiar. Dejó las luces encendidas, la mesa puesta y la puerta sin echar el cerrojo, por si acaso.

Sigue esperando. Ha aprendido a que la espera se parezca a la compañía.

¿Ya sabes quién es? 👇

Halloween 2026 · 02 / 04`,
    tags: "#halloween2026 #novia #velasartesanales #velasdesoya #halloweendecor #velastematicas #velascolombia #luminni",
  },
  {
    id: "06-cita-novia",
    fecha: "Sábado 19 de septiembre",
    hora: "11:00",
    tipo: "Cita 02",
    porque:
      "La frase más fuerte de las cuatro. Va en sábado, que es cuando la gente tiene tiempo de leer y guardar.",
    caption: `Ramo marchito.

Un ramo de rosas con violeta y tallo verde que alguien dejó junto a una copa olvidada: cereza negra y vino tinto lo van tiñendo por dentro, hasta que solo quedan pachulí y vainilla.

El segundo de los cuatro objetos de HALLOWEEN 2026.
147 g · 28–32 horas · fragancia importada

luminni.store`,
    tags: "#velasaromaticas #halloween2026 #rosas #velasdesoya #velasartesanales #velastematicas #velascolombia #luminni",
  },
];

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function dataUri(path) {
  const buf = await readFile(resolve(process.cwd(), path));
  return `data:image/jpeg;base64,${buf.toString("base64")}`;
}

const CSS = `
:root {
  --sheet: #cbc5b9;
  --card: #ded9cf;
  --ink: #26241f;
  --ink-soft: #5d584e;
  --rule: rgba(38, 36, 31, 0.22);
  --accent: #8a5a3c;
  --display: "Bodoni Moda", Georgia, serif;
  --sans: "Geist", "Helvetica Neue", Arial, sans-serif;
  --mono: "Geist Mono", ui-monospace, Consolas, monospace;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --sheet: #1b1a18;
    --card: #232220;
    --ink: #ddd8ce;
    --ink-soft: #928c81;
    --rule: rgba(221, 216, 206, 0.2);
    --accent: #c07a52;
  }
}

:root[data-theme="dark"] {
  --sheet: #1b1a18;
  --card: #232220;
  --ink: #ddd8ce;
  --ink-soft: #928c81;
  --rule: rgba(221, 216, 206, 0.2);
  --accent: #c07a52;
}

body {
  background: var(--sheet);
  color: var(--ink);
  font-family: var(--sans);
  line-height: 1.6;
  margin: 0;
  padding: clamp(20px, 4vw, 56px);
}

.head {
  max-width: 1180px;
  margin: 0 auto clamp(36px, 6vw, 68px);
  padding-bottom: 26px;
  border-bottom: 1px solid var(--rule);
}

.eyebrow {
  font-family: var(--mono);
  font-size: 0.6875rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--accent);
  margin: 0 0 0.7rem;
}

h1 {
  font-family: var(--display);
  font-weight: 400;
  font-size: clamp(2.2rem, 6vw, 3.4rem);
  line-height: 1;
  letter-spacing: -0.02em;
  margin: 0 0 1rem;
}

.lede {
  margin: 0;
  max-width: 62ch;
  color: var(--ink-soft);
  font-size: 0.9375rem;
}

.feed {
  max-width: 1180px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: clamp(28px, 4vw, 44px);
}

.post {
  display: grid;
  grid-template-columns: minmax(0, 300px) minmax(0, 1fr);
  gap: clamp(20px, 3vw, 36px);
  background: var(--card);
  padding: clamp(18px, 2.5vw, 28px);
  border-radius: 2px;
}

@media (max-width: 780px) {
  .post { grid-template-columns: 1fr; }
}

.post img {
  width: 100%;
  height: auto;
  display: block;
  box-shadow: 0 6px 22px rgba(0, 0, 0, 0.32);
}

.meta {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  min-width: 0;
}

.cuando {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.6rem 1rem;
  padding-bottom: 0.7rem;
  border-bottom: 1px solid var(--rule);
}

.cuando .fecha {
  font-family: var(--display);
  font-size: 1.35rem;
  line-height: 1.1;
}

.cuando .hora {
  font-family: var(--mono);
  font-size: 0.9375rem;
  color: var(--accent);
  font-variant-numeric: tabular-nums;
}

.cuando .tipo {
  margin-left: auto;
  font-family: var(--mono);
  font-size: 0.5625rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--ink-soft);
}

.porque {
  margin: 0;
  font-size: 0.875rem;
  color: var(--ink-soft);
  font-style: italic;
}

.rotulo {
  font-family: var(--mono);
  font-size: 0.5625rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--ink-soft);
  margin: 0 0 0.4rem;
}

.caption {
  margin: 0;
  white-space: pre-wrap;
  font-size: 0.9375rem;
  line-height: 1.65;
  background: var(--sheet);
  padding: 1rem 1.1rem;
  border-left: 2px solid var(--accent);
}

.tags {
  margin: 0;
  font-size: 0.8125rem;
  color: var(--ink-soft);
  word-break: break-word;
}
`;

async function main() {
  const bloques = [];
  for (const p of POSTS) {
    const src = await dataUri(`public/instagram/preview/${p.id}.jpg`);
    bloques.push(`
  <article class="post">
    <img src="${src}" alt="Publicación ${esc(p.tipo)}: ${esc(p.fecha)}" />
    <div class="meta">
      <div class="cuando">
        <span class="fecha">${esc(p.fecha)}</span>
        <span class="hora">${esc(p.hora)}</span>
        <span class="tipo">${esc(p.tipo)}</span>
      </div>
      <p class="porque">${esc(p.porque)}</p>
      <div>
        <p class="rotulo">Caption</p>
        <p class="caption">${esc(p.caption)}</p>
      </div>
      <div>
        <p class="rotulo">Hashtags</p>
        <p class="tags">${esc(p.tags)}</p>
      </div>
    </div>
  </article>`);
  }

  const html = `<title>Primeros posts de LUMINNI</title>
<meta name="viewport" content="width=device-width, initial-scale=1" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  rel="stylesheet"
  href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,400&family=Geist+Mono:wght@400;500&family=Geist:wght@400;500&display=swap"
/>
<style>
${CSS}
</style>

<header class="head">
  <p class="eyebrow">LUMINNI · del 8 al 19 de septiembre</p>
  <h1>Primeros posts</h1>
  <p class="lede">
    Seis publicaciones para las dos primeras semanas, tres por semana.
    Horarios en hora de Colombia. La secuencia va de menos a más: se abre sin
    explicar nada, se fija el tono, y solo entonces aparecen los personajes,
    uno cada semana. Nada de producto todavía — eso llega cuando ya haya
    alguien mirando.
  </p>
</header>

<main class="feed">
${bloques.join("\n")}
</main>
`;

  const out = resolve(process.cwd(), "docs/instagram.html");
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, html);
  console.log("✓ docs/instagram.html");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
