#!/usr/bin/env node
/**
 * Genera la hoja de contactos de las etiquetas en docs/etiquetas.html
 *
 *   node scripts/etiquetas.mjs
 *
 * Las etiquetas llegan terminadas desde gpt-image-2: imagen, tipografía y
 * composición vienen de una sola generación. Aquí no se compone nada
 * encima, solo se presentan a tamaño de impresión con sus datos.
 *
 * Los prompts que las produjeron viven en docs/APIMART.md, para poder
 * regenerar una sola o afinarla sin volver a deducirlos.
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, dirname } from "node:path";

const OBJETOS = [
  {
    slug: "pumpkin-king",
    idx: "01",
    nombre: "Pumpkin King",
    alias: "El Rey Calabaza",
    scent: "Reinado de otoño",
    acc: "#c4682f",
    color: "Calabaza",
  },
  {
    slug: "the-lost-bride",
    idx: "02",
    nombre: "The Lost Bride",
    alias: "La Novia Perdida",
    scent: "Ramo marchito",
    acc: "#93afb4",
    color: "Azul velorio",
  },
  {
    slug: "the-lonely-creature",
    idx: "03",
    nombre: "The Lonely Creature",
    alias: "La Criatura Solitaria",
    scent: "Jardín abandonado",
    acc: "#7e9166",
    color: "Musgo",
  },
  {
    slug: "strange-man",
    idx: "04",
    nombre: "Strange Man",
    alias: "El Hombre Extraño",
    scent: "Marea errática",
    acc: "#a3ae45",
    color: "Verde ácido",
  },
];

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Para la vista previa se embeben los JPEG ligeros de final/preview.
 * Los PNG de final/ son los de imprenta y pesan demasiado para una pagina.
 */
async function dataUri(path) {
  const buf = await readFile(resolve(process.cwd(), path));
  return `data:image/jpeg;base64,${buf.toString("base64")}`;
}

const CSS = `
:root {
  --sheet: #cbc5b9;
  --ink: #26241f;
  --ink-soft: #5d584e;
  --rule: rgba(38, 36, 31, 0.22);
  --accent: #8a5a3c;
  --display: "Bodoni Moda", "Didot", "Bodoni MT", Georgia, serif;
  --sans: "Geist", "Helvetica Neue", Arial, sans-serif;
  --mono: "Geist Mono", ui-monospace, Consolas, monospace;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --sheet: #1b1a18;
    --ink: #ddd8ce;
    --ink-soft: #928c81;
    --rule: rgba(221, 216, 206, 0.2);
    --accent: #c07a52;
  }
}

:root[data-theme="dark"] {
  --sheet: #1b1a18;
  --ink: #ddd8ce;
  --ink-soft: #928c81;
  --rule: rgba(221, 216, 206, 0.2);
  --accent: #c07a52;
}

body {
  background: var(--sheet);
  color: var(--ink);
  font-family: var(--sans);
  line-height: 1.55;
  margin: 0;
  padding: clamp(20px, 4vw, 56px);
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.head {
  max-width: 1240px;
  margin: 0 auto clamp(36px, 6vw, 72px);
  padding-bottom: 28px;
  border-bottom: 1px solid var(--rule);
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  gap: clamp(24px, 5vw, 64px);
  align-items: start;
}

@media (max-width: 820px) {
  .head { grid-template-columns: 1fr; }
}

.eyebrow {
  font-family: var(--mono);
  font-size: 0.6875rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--accent);
  margin: 0 0 0.75rem;
}

h1 {
  font-family: var(--display);
  font-weight: 400;
  font-size: clamp(2.2rem, 6vw, 3.4rem);
  line-height: 1;
  letter-spacing: -0.02em;
  margin: 0 0 1rem;
  text-wrap: balance;
}

.lede {
  margin: 0;
  max-width: 52ch;
  color: var(--ink-soft);
  font-size: 0.9375rem;
}

.notes h2 {
  font-family: var(--mono);
  font-size: 0.625rem;
  font-weight: 500;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--ink-soft);
  margin: 0 0 0.9rem;
}

.notes ul {
  margin: 0;
  padding-left: 1.05rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  font-size: 0.875rem;
  color: var(--ink-soft);
}

.notes b { color: var(--ink); font-weight: 500; }

.heroes {
  max-width: 1240px;
  margin: 0 auto clamp(40px, 6vw, 76px);
  display: flex;
  flex-direction: column;
  gap: clamp(28px, 4vw, 48px);
}

.hero {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.hero img {
  width: 100%;
  height: auto;
  display: block;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.45);
}

.hero figcaption {
  font-size: 0.8125rem;
  color: var(--ink-soft);
}

.hero figcaption b {
  font-family: var(--mono);
  font-size: 0.625rem;
  letter-spacing: 0.13em;
  text-transform: uppercase;
  color: var(--accent);
  font-weight: 500;
}

.grid {
  max-width: 1240px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: clamp(36px, 5vw, 64px);
}

.fila {
  display: grid;
  grid-template-columns: minmax(0, 190px) minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(16px, 3vw, 32px);
  align-items: start;
  padding-top: clamp(24px, 3vw, 36px);
  border-top: 1px solid var(--rule);
}

@media (max-width: 900px) {
  .fila {
    grid-template-columns: 1fr;
  }
}

.fila-head {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.fila figure {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.fila figure img {
  width: 100%;
  height: auto;
  display: block;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.3);
}

.fila figcaption {
  font-family: var(--mono);
  font-size: 0.625rem;
  letter-spacing: 0.13em;
  text-transform: uppercase;
  color: var(--ink-soft);
}

.cap-top {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-family: var(--mono);
  font-size: 0.625rem;
  letter-spacing: 0.13em;
  text-transform: uppercase;
  color: var(--ink-soft);
}

.cap-top i {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: var(--sw);
  flex-shrink: 0;
}

.cap-name {
  margin: 0;
  font-family: var(--display);
  font-weight: 400;
  font-size: 1.3rem;
  line-height: 1.1;
}

.cap-meta { font-size: 0.8125rem; color: var(--ink-soft); }
`;

async function main() {
  const heroes = [
    {
      src: await dataUri("public/etiquetas/final/preview/bodegon-hueso.jpg"),
      titulo: "Un solo color",
      pie: "Las cuatro etiquetas en el hueso del logo, con emblema y tipografía en tinta casi negra.",
    },
    {
      src: await dataUri("public/etiquetas/final/preview/bodegon-color.jpg"),
      titulo: "Emblema por personaje",
      pie: "Mismo hueso y misma tipografía; solo cambia el color del emblema.",
    },
  ];

  const filas = [];
  for (const o of OBJETOS) {
    const mono = await dataUri(`public/etiquetas/final/preview/hueso-${o.slug}.jpg`);
    const color = await dataUri(`public/etiquetas/final/preview/hueso-color-${o.slug}.jpg`);
    filas.push(`
  <section class="fila">
    <header class="fila-head">
      <p class="cap-top"><i style="--sw:${o.acc}"></i>${o.idx} / 04 · ${esc(o.color)}</p>
      <h2 class="cap-name">${esc(o.nombre)}</h2>
      <p class="cap-meta">${esc(o.alias)} · ${esc(o.scent)}</p>
    </header>
    <figure>
      <img src="${mono}" alt="Etiqueta de ${esc(o.nombre)} en un solo color" />
      <figcaption>Un solo color</figcaption>
    </figure>
    <figure>
      <img src="${color}" alt="Etiqueta de ${esc(o.nombre)} con el emblema en color" />
      <figcaption>Emblema en ${esc(o.color).toLowerCase()}</figcaption>
    </figure>
  </section>`);
  }

  const html = `<title>Etiquetas Halloween 2026</title>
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
  <div>
    <p class="eyebrow">LUMINNI · Halloween 2026</p>
    <h1>Etiquetas</h1>
    <p class="lede">
      Las cuatro etiquetas sobre el hueso del logo, en dos variantes: todas
      en la misma tinta, o con el emblema en el color de su personaje.
      Salen terminadas de una sola generación con gpt-image-2.
    </p>
  </div>
  <div class="notes">
    <h2>Antes de mandar a imprimir</h2>
    <ul>
      <li><b>2048 × 1360 px</b>, formato 3:2. Da 173 × 115 mm a 300 ppp: suficiente para una etiqueta de 90 × 60 mm.</li>
      <li>Los archivos <b>no llevan sangrado</b>. Pide a la litografía que añada 3 mm.</li>
      <li>Los bodegones son <b>mockups</b>: el modelo redibuja la letra pequeña y se degrada. Los archivos de imprenta son las etiquetas sueltas de abajo.</li>
      <li>Falta la <b>etiqueta trasera</b> con peso, cera, duración y precauciones de uso.</li>
    </ul>
  </div>
</header>

<div class="heroes">
${heroes
  .map(
    (h) => `  <figure class="hero">
    <img src="${h.src}" alt="Las cuatro velas con las etiquetas puestas: ${esc(h.titulo)}" />
    <figcaption><b>${esc(h.titulo)}</b> — ${esc(h.pie)}</figcaption>
  </figure>`,
  )
  .join("\n")}
</div>

<main class="grid">
${filas.join("\n")}
</main>
`;

  const out = resolve(process.cwd(), "docs/etiquetas.html");
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, html);
  console.log("\u2713 docs/etiquetas.html");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
