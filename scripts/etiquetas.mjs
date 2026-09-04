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

.ficha-imp {
  width: 100%;
  border-collapse: collapse;
  margin: 0 0 1.1rem;
  font-size: 0.8125rem;
  color: var(--ink-soft);
}

.ficha-imp th {
  text-align: left;
  vertical-align: top;
  padding: 0.3rem 0.9rem 0.3rem 0;
  font-family: var(--mono);
  font-size: 0.5625rem;
  font-weight: 500;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  white-space: nowrap;
  width: 1%;
}

.ficha-imp td {
  padding: 0.3rem 0;
  border-bottom: 1px solid var(--rule);
}

.ficha-imp b {
  color: var(--ink);
  font-weight: 500;
}

.ficha-imp code {
  font-family: var(--mono);
  font-size: 0.9em;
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
  grid-template-columns: minmax(0, 170px) minmax(0, 1.6fr) minmax(0, 1fr);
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
  width: 22px;
  height: 1px;
  background: var(--accent);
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
  const hero = await dataUri("public/etiquetas/final/preview/bodegon.jpg");

  const filas = [];
  for (const o of OBJETOS) {
    const frente = await dataUri(`public/etiquetas/final/preview/v-${o.slug}.jpg`);
    const dorso = await dataUri(`public/etiquetas/final/preview/warning-${o.slug}.jpg`);
    filas.push(`
  <section class="fila">
    <header class="fila-head">
      <p class="cap-top"><i></i>${o.idx} / 04</p>
      <h2 class="cap-name">${esc(o.nombre)}</h2>
      <p class="cap-meta">${esc(o.alias)}<br />${esc(o.scent)}</p>
    </header>
    <figure class="f-frente">
      <img src="${frente}" alt="Etiqueta frontal de ${esc(o.nombre)}" />
      <figcaption>Frente · 78 × 44 mm</figcaption>
    </figure>
    <figure class="f-dorso">
      <img src="${dorso}" alt="Etiqueta circular de base de ${esc(o.nombre)}" />
      <figcaption>Base · ⌀ 55 mm</figcaption>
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
      Dos etiquetas por vela, a dos tintas sobre el hueso del logo: la
      frontal vertical con el personaje y su aroma, y la circular de base
      con las precauciones de uso y la ficha técnica.
    </p>
  </div>
  <div class="notes">
    <h2>Ficha para la litografía</h2>
    <table class="ficha-imp">
      <tr><th>Frente</th><td>corte <b>78 × 44 mm</b> · con sangrado <b>84 × 50 mm</b></td></tr>
      <tr><th></th><td>4136 × 2456 px · <b>1250 ppp</b> al tamaño de corte</td></tr>
      <tr><th>Base</th><td>troquel circular <b>⌀ 55 mm</b> · 2048 × 2048 px</td></tr>
      <tr><th>Tintas</th><td>dos planas: hueso <b>#E9E4DA</b> y negro <b>#0C0C0B</b></td></tr>
      <tr><th>Margen</th><td>3 mm de sangrado ya incluido en <code>etiquetas/imprenta/</code></td></tr>
      <tr><th>Envase</th><td>⌀ 69,9 mm · alto 84,8 mm · circunferencia <b>220 mm</b></td></tr>
      <tr><th>Colocación</th><td>a <b>8 mm del suelo</b>; el borde superior queda en 52 mm, justo bajo la línea de 6 oz (llenado 46 mm + base)</td></tr>
    </table>
    <ul>
      <li>A dos tintas planas sale más barato y más nítido que cuatricromía. Dilo al pedir presupuesto.</li>
      <li>El bodegón es un <b>mockup</b>, no un archivo de imprenta: ahí la letra pequeña la redibuja el modelo.</li>
    </ul>
  </div>
</header>

<figure class="hero">
  <img src="${hero}" alt="Las cuatro velas de Halloween 2026 con las etiquetas verticales" />
  <figcaption>La colección montada. Mockup, no archivo de imprenta.</figcaption>
</figure>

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
