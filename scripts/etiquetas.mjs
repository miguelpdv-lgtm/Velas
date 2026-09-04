#!/usr/bin/env node
/**
 * Genera la hoja de etiquetas imprimible en docs/etiquetas.html
 *
 *   node scripts/etiquetas.mjs
 *
 * Cada vela lleva dos etiquetas: la frontal (obsidiana, con la textura y
 * la silueta del personaje) y la trasera (hueso, con las notas, la ficha
 * técnica y las advertencias de uso). Medidas reales: 60×80 mm de corte,
 * 3 mm de sangrado.
 *
 * Cada objeto tiene su propio acento, tomado del mundo del personaje, y
 * su propia silueta. Es lo único que cambia entre etiquetas: la retícula,
 * la tipografía y la jerarquía son idénticas en las cuatro, que es lo que
 * hace que se lean como una colección y no como cuatro diseños sueltos.
 *
 * La tipografía y el logo NO se generan con IA: se componen aquí con la
 * Bodoni real y el PNG del monograma. Una sola familia, siempre redonda —
 * nunca se alterna a cursiva. Ver docs/APIMART.md.
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, dirname } from "node:path";

const COLECCION = { nombre: "HALLOWEEN", anio: 2026 };

/** Ficha común a todos los objetos. Fuente: OBJETO en src/lib/collections.ts */
const FICHA = [
  ["Cera", "Soya 100%"],
  ["Peso neto", "147 g"],
  ["Duración", "28 – 32 h"],
  ["Pabilo", "Algodón, sin plomo"],
];

/**
 * Advertencias de uso. No son decorativas: una vela que se vende sin ellas
 * está incompleta, y en varios mercados es un requisito legal.
 */
const ADVERTENCIAS = [
  "No dejar la vela encendida sin vigilancia.",
  "Mantener fuera del alcance de niños y mascotas.",
  "Recortar el pabilo a 5 mm antes de cada encendido.",
  "No encender más de 4 horas seguidas.",
  "Colocar sobre superficie resistente al calor, lejos de corrientes de aire y materiales inflamables.",
  "Dejar de usar cuando queden 10 mm de cera.",
];

/**
 * `acc` es el acento sobre obsidiana (frente) y `accDeep` su variante
 * profunda sobre hueso (dorso), donde el claro no tendría contraste.
 * Los dos salen del mundo de cada personaje, no de una paleta genérica.
 */
const OBJETOS = [
  {
    slug: "pumpkin-king",
    idx: "01",
    top: "Pumpkin",
    em: "King",
    alias: "El Rey Calabaza",
    scent: "Reinado de otoño",
    acc: "#c4682f",
    accDeep: "#9a4f1d",
    color: "Calabaza",
    quote: "Él reina donde el otoño nunca termina.",
    desc: "Calabaza especiada, canela, nuez moscada y clavo envueltos en una nube cremosa, sobre un fondo cálido de ámbar y vainilla.",
    notas: [
      ["Salida", "Canela, nuez moscada, clavo"],
      ["Corazón", "Calabaza especiada, nube cremosa"],
      ["Fondo", "Ámbar, vainilla"],
    ],
  },
  {
    slug: "the-lost-bride",
    idx: "02",
    top: "The Lost",
    em: "Bride",
    alias: "La Novia Perdida",
    scent: "Ramo marchito",
    acc: "#93afb4",
    accDeep: "#4a6a71",
    color: "Azul velorio",
    quote: "Dejó las luces encendidas por alguien que nunca llegó.",
    desc: "Rosa fresca con un toque verde de tallo, girada hacia lo oscuro por un matiz de vino tinto y frutos negros, suavizada al cierre por ámbar y vainilla.",
    notas: [
      ["Salida", "Rosa fresca, tallo verde"],
      ["Corazón", "Vino tinto, frutos negros"],
      ["Fondo", "Ámbar, vainilla"],
    ],
  },
  {
    slug: "the-lonely-creature",
    idx: "03",
    top: "The Lonely",
    em: "Creature",
    alias: "La Criatura Solitaria",
    scent: "Jardín abandonado",
    acc: "#7e9166",
    accDeep: "#4c5f3e",
    color: "Musgo",
    quote: "Aprendió a reconocer los pasos que nunca regresan.",
    desc: "Musgo húmedo y terroso, ámbar suave y haba tonka de fondo, con humo, cedro tostado y patchouli por encima.",
    notas: [
      ["Salida", "Humo, cedro tostado"],
      ["Corazón", "Patchouli, musgo húmedo"],
      ["Fondo", "Ámbar suave, haba tonka"],
    ],
  },
  {
    slug: "strange-man",
    idx: "04",
    top: "Strange",
    em: "Man",
    alias: "El Hombre Extraño",
    scent: "Marea errática",
    acc: "#a3ae45",
    accDeep: "#67711f",
    color: "Verde ácido",
    quote: "Nadie sabe adónde va cuando se apaga la vela.",
    desc: "Notas marinas oscuras y almizcladas, con un toque de sándalo, interrumpidas por un chispazo inesperado de vino y frutos negros.",
    notas: [
      ["Salida", "Chispazo de vino, frutos negros"],
      ["Corazón", "Notas marinas oscuras"],
      ["Fondo", "Almizcle, sándalo"],
    ],
  },
];

/* ------------------------------------------------------------------ */

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function dataUri(path, mime) {
  const buf = await readFile(resolve(process.cwd(), path));
  return `data:${mime};base64,${buf.toString("base64")}`;
}

function frente(o, a) {
  return `
  <figure class="board">
    <div class="label label--front" style="--acc:${o.acc};--tex:url('${a.tex}')">
      <div class="scrim"></div>
      <div class="lf">
        <header class="lf-top">
          <img class="seal" src="${a.seal}" alt="" />
          <span class="wordmark">LUMINNI</span>
        </header>

        <div class="figure">
          <img src="${a.sil}" alt="Silueta de ${esc(o.alias)}" />
        </div>

        <div class="lf-bottom">
          <p class="marker"><i></i>${esc(COLECCION.nombre)} ${COLECCION.anio}<b>${o.idx}</b></p>
          <h2 class="name">${esc(o.top)}<span>${esc(o.em)}</span></h2>
          <p class="alias">${esc(o.alias)}</p>
          <hr class="lf-rule" />
          <p class="scent">${esc(o.scent)}</p>
        </div>
      </div>
      <div class="trim" aria-hidden="true"></div>
    </div>
    <figcaption>${esc(o.top)} ${esc(o.em)} · frente · 60 × 80 mm</figcaption>
  </figure>`;
}

function dorso(o, a) {
  return `
  <figure class="board">
    <div class="label label--back" style="--acc:${o.acc};--acc-deep:${o.accDeep}">
      <div class="lb">
        <header class="lb-top">
          <img class="mono" src="${a.mark}" alt="" />
          <p class="quote">${esc(o.quote)}</p>
          <img class="sil-back" src="${a.silBack}" alt="" />
        </header>

        <div class="lb-body">
          <p class="desc">${esc(o.desc)}</p>

          <dl class="notas">
            ${o.notas
              .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
              .join("\n            ")}
          </dl>

          <dl class="ficha">
            ${FICHA.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join(
              "\n            ",
            )}
          </dl>

          <p class="imported">Fragancias importadas · Vertida a mano en Colombia</p>
        </div>

        <footer class="lb-foot">
          <p class="warn"><b>Precauciones.</b> ${ADVERTENCIAS.map(esc).join(" ")}</p>
          <p class="org"><span>luminni.co</span><b>${esc(COLECCION.nombre)} ${COLECCION.anio} · ${o.idx}/04</b></p>
        </footer>
      </div>
      <div class="trim" aria-hidden="true"></div>
    </div>
    <figcaption>${esc(o.top)} ${esc(o.em)} · dorso · 60 × 80 mm</figcaption>
  </figure>`;
}

async function main() {
  const seal = await dataUri("public/etiquetas/print/sello.png", "image/png");
  const mark = await dataUri("public/etiquetas/print/monograma.png", "image/png");

  const pares = [];
  for (const o of OBJETOS) {
    const a = {
      seal,
      mark,
      tex: await dataUri(`public/etiquetas/print/${o.slug}.jpg`, "image/jpeg"),
      sil: await dataUri(`public/etiquetas/print/sil-${o.slug}.png`, "image/png"),
      silBack: await dataUri(`public/etiquetas/print/sil-${o.slug}-dorso.png`, "image/png"),
    };
    pares.push(
      `<section class="pair" id="${o.slug}">${frente(o, a)}${dorso(o, a)}</section>`,
    );
  }

  const swatches = OBJETOS.map(
    (o) =>
      `<li><i style="--sw:${o.acc}"></i>${esc(o.color)} · ${esc(o.top)} ${esc(o.em)}</li>`,
  ).join("\n      ");

  const css = await readFile(resolve(process.cwd(), "scripts/etiquetas.css"), "utf8");

  const html = `<title>Etiquetas Halloween 2026</title>
<meta name="viewport" content="width=device-width, initial-scale=1" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  rel="stylesheet"
  href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,400;6..96,500&family=Geist+Mono:wght@400;500&family=Geist:wght@400;500&display=swap"
/>
<style>
${css}
</style>

<header class="sheet-head no-print">
  <div>
    <p class="eyebrow">LUMINNI · Halloween 2026</p>
    <h1>Etiquetas</h1>
    <p class="lede">
      Ocho etiquetas a tamaño real: frente y dorso de los cuatro objetos.
      Corte 60 × 80 mm, sangrado 3 mm, margen de seguridad 5 mm.
      Cada objeto trae su acento y su silueta; la retícula y la tipografía
      son idénticas en los cuatro, para que se lean como una colección.
      La línea discontinua marca el corte y no se imprime.
    </p>
    <ul class="swatches">
      ${swatches}
    </ul>
  </div>
  <div class="howto">
    <h2>Para imprimir</h2>
    <ol>
      <li>Imprimir a <b>escala 100 %</b>. Sin «ajustar a página»: eso encoge el pliego y las medidas dejan de ser reales.</li>
      <li>Guardar como PDF y enviarlo a la litografía pidiendo <b>corte a 60 × 80 mm</b>.</li>
      <li>Papel sugerido: adhesivo mate de 90 g. El frente pide tinta densa; el dorso, papel sin brillo para que se pueda leer.</li>
    </ol>
  </div>
</header>

<main class="sheet">
${pares.join("\n")}
</main>
`;

  const out = resolve(process.cwd(), "docs/etiquetas.html");
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, html);
  console.log(`✓ docs/etiquetas.html`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
