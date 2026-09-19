#!/usr/bin/env node
/**
 * Generación de imágenes vía Apimart, sin dependencias (Node 18+).
 *
 *   node scripts/apimart.mjs balance
 *   node scripts/apimart.mjs gen --prompt "..." --out public/objetos/pumpkin-king.png
 *   node scripts/apimart.mjs gen --preset objeto --prompt "..." --size 4:5 --out ruta.png
 *
 * La API es asíncrona: se envía la tarea, se consulta hasta que termina y la
 * imagen se descarga a disco. Las URLs que devuelve Apimart caducan a las 24h,
 * así que descargar siempre es obligatorio — nunca guardes la URL y ya.
 *
 * Contrato completo y guía de prompts en docs/APIMART.md
 */

import { writeFile, readFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const BASE = "https://api.apimart.ai/v1";

/* ------------------------------------------------------------------ */
/* Entorno                                                             */
/* ------------------------------------------------------------------ */

/** Lee .env.local sin dependencias. La clave nunca se imprime. */
async function loadKey() {
  if (process.env.APIMART_API_KEY) return process.env.APIMART_API_KEY;
  for (const file of [".env.local", ".env"]) {
    try {
      const raw = await readFile(resolve(process.cwd(), file), "utf8");
      const hit = raw.match(/^\s*APIMART_API_KEY\s*=\s*(.+?)\s*$/m);
      if (hit) return hit[1].replace(/^["']|["']$/g, "");
    } catch {
      /* el archivo puede no existir: se prueba el siguiente */
    }
  }
  fail(
    "Falta APIMART_API_KEY.\n" +
      "Añádela a .env.local (está en .gitignore):\n" +
      '  echo "APIMART_API_KEY=tu_clave" >> .env.local',
  );
}

/* ------------------------------------------------------------------ */
/* Estilo de marca                                                     */
/* ------------------------------------------------------------------ */

/**
 * Preambulos que fijan la dirección de arte de LUMINNI. El prompt suelto
 * de un modelo tiende al stock luminoso y saturado; esto lo empuja al
 * mundo del sitio: obsidiana #0C0C0B, hueso #E9E4DA, ámbar #BB603B.
 *
 * Todos terminan prohibiendo texto: la tipografía se compone aparte, con
 * la Bodoni real, porque los modelos deforman las tildes y la ñ.
 */
const PRESETS = {
  /** Ficha de producto y portadas: el objeto como retrato. */
  objeto:
    "Cinematic still life, single subject centered, deep obsidian black background (#0C0C0B), " +
    "warm amber key light from one side (#BB603B), bone-white highlights (#E9E4DA), " +
    "strong chiaroscuro, heavy shadow, 85mm lens, shallow depth of field, " +
    "fine 35mm film grain, muted desaturated palette, gothic romantic mood, editorial perfume advertising",

  /** Fondos y texturas para superponer tipografía después. */
  atmosfera:
    "Abstract atmospheric texture, near-black obsidian field (#0C0C0B), " +
    "faint amber glow (#BB603B) bleeding from one edge, smoke and dust motes, " +
    "large areas of empty negative space, extremely low contrast detail, " +
    "35mm film grain, moody and restrained, no subject in the center",

  /** Los personajes: sugerir, no ilustrar. */
  personaje:
    "Dark romantic cinematic portrait, figure half-lost in shadow, silhouette and implication rather than detail, " +
    "single warm amber light source (#BB603B), obsidian background (#0C0C0B), " +
    "desaturated muted palette, heavy film grain, painterly, mysterious, " +
    "Gothic storybook atmosphere, face obscured or turned away",

  /** Taller, cera, manos: el proceso artesanal. */
  proceso:
    "Documentary macro photograph, artisan candle making, hands working, molten wax, " +
    "warm amber candlelight (#BB603B) against a dark obsidian workshop (#0C0C0B), " +
    "natural imperfect light, shallow focus, 35mm film grain, intimate and unstyled",
};

/** Nunca queremos letras: la tipografía va encima, hecha aparte. */
const NO_TEXT =
  "No text, no lettering, no typography, no words, no letters, no numbers, " +
  "no logo, no watermark, no signature, no captions.";

/* ------------------------------------------------------------------ */
/* Cliente                                                             */
/* ------------------------------------------------------------------ */

async function api(key, path, init = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    fail(`Respuesta no-JSON de ${path} (HTTP ${res.status}):\n${text.slice(0, 400)}`);
  }

  // Apimart devuelve el error dentro del cuerpo incluso con HTTP 200.
  if (body?.error) {
    const e = body.error;
    fail(`Apimart ${e.code ?? res.status} (${e.type ?? "error"}): ${e.message ?? text}`);
  }
  if (!res.ok) fail(`HTTP ${res.status} en ${path}:\n${text.slice(0, 400)}`);

  return body;
}

async function balance(key) {
  const b = await api(key, "/user/balance");
  console.log(
    `Saldo: ${b.remain_balance ?? "?"} · Créditos: ${b.remain_credits ?? "?"}` +
      ` · Gastado: ${b.used_balance ?? "?"}`,
  );
}

/** Envía la tarea y devuelve su id. */
async function submit(key, payload) {
  const body = await api(key, "/images/generations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const task = Array.isArray(body.data) ? body.data[0] : body.data;
  const id = task?.task_id;
  if (!id) fail(`Sin task_id en la respuesta:\n${JSON.stringify(body, null, 2)}`);
  return id;
}

/**
 * Consulta hasta que la tarea termina. Espera 3s entre intentos: generar
 * suele tardar entre 20s y 90s según el modelo y la resolución.
 */
async function poll(key, taskId, { timeoutMs = 300_000 } = {}) {
  const started = Date.now();
  let last = "";

  for (;;) {
    const { data } = await api(key, `/tasks/${taskId}?language=es`);
    const status = data?.status;

    if (status !== last) {
      process.stderr.write(`\n  ${status}`);
      last = status;
    } else {
      process.stderr.write(".");
    }

    if (status === "completed" || status === "succeeded") {
      process.stderr.write("\n");
      return data;
    }
    if (status === "failed" || status === "error") {
      process.stderr.write("\n");
      fail(`La tarea falló: ${JSON.stringify(data)}`);
    }
    if (Date.now() - started > timeoutMs) {
      process.stderr.write("\n");
      fail(`Tiempo agotado tras ${timeoutMs / 1000}s. Consulta luego: task_id=${taskId}`);
    }

    await new Promise((r) => setTimeout(r, 3000));
  }
}

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
// Chunks imprescindibles para que un PNG se vea igual. Todo lo demás —texto,
// XMP, eXIf, y el chunk `caBX` donde el estándar C2PA guarda su manifiesto—
// se descarta. gpt-image-2 incrusta ahí un C2PA que declara "generado por
// IA con OpenAI"; Instagram lo lee al publicar y aplica su etiqueta
// automática. Esto no cambia que la imagen sea generada por IA, solo evita
// que Instagram lo detecte por este metadato — decidir si declararlo de
// otra forma es cosa de quien publica, no de este script.
const PNG_KEEP = new Set(["IHDR", "PLTE", "tRNS", "IDAT", "IEND"]);

function stripPngMetadata(buf) {
  if (buf.length < 8 || !buf.subarray(0, 8).equals(PNG_SIG)) return buf; // no es PNG
  const kept = [];
  let off = 8;
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const end = off + 8 + len + 4; // length + type + data + crc
    if (end > buf.length) break; // chunk truncado: no tocar, devolver tal cual
    if (PNG_KEEP.has(type)) kept.push(buf.subarray(off, end));
    off = end;
  }
  return Buffer.concat([PNG_SIG, ...kept]);
}

/** Las URLs caducan a las 24h: hay que traerse los bytes ya. */
async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok) fail(`No se pudo descargar la imagen: HTTP ${res.status}`);
  let buf = Buffer.from(await res.arrayBuffer());
  buf = stripPngMetadata(buf);
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, buf);
  return buf.length;
}

/* ------------------------------------------------------------------ */
/* CLI                                                                 */
/* ------------------------------------------------------------------ */

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) out[key] = true;
      else {
        // --ref puede repetirse
        if (key === "ref" || key === "ref-file") (out[key] ??= []).push(next);
        else out[key] = next;
        i++;
      }
    } else out._.push(a);
  }
  return out;
}

function fail(msg) {
  console.error(`\n✗ ${msg}\n`);
  process.exit(1);
}

const USAGE = `
LUMINNI · generación de imágenes con Apimart

  node scripts/apimart.mjs balance
  node scripts/apimart.mjs gen --prompt "..." --out public/ruta.png [opciones]
  node scripts/apimart.mjs presets

Opciones de "gen":
  --prompt <texto>    Descripción. Obligatorio.
  --out <ruta>        Dónde guardar. Obligatorio. Se crean las carpetas.
  --preset <nombre>   objeto | atmosfera | personaje | proceso
  --model <id>        gemini-3-pro-image-preview (def.) | seedream-5-0-pro |
                      seedream-4.5 | gpt-image-2  (seedance-* es video, no imagen)
  --size <ratio>      1:1 (def.) | 4:5 | 9:16 | 16:9 | 3:4 | 4:3 | 2:3 | 3:2 | auto
                      También <ancho>x<alto> en px exactos (seedream-5-0-pro)
  --resolution <r>    1K | 2K (def.) | 4K
  --n <número>        Cuántas variantes (def. 1). Se guardan con sufijo -1, -2...
  --ref <url>         Imagen de referencia por URL. Repetible.
  --ref-file <ruta>   Imagen de referencia desde disco. Repetible.
  --allow-text        No añadir la prohibición de texto al prompt.
  --raw               Ignorar el preset de marca por completo.
`;

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];

  if (!cmd || args.help) return console.log(USAGE);

  if (cmd === "presets") {
    for (const [k, v] of Object.entries(PRESETS)) console.log(`\n── ${k}\n${v}`);
    return;
  }

  const key = await loadKey();

  if (cmd === "balance") return balance(key);

  if (cmd !== "gen") fail(`Comando desconocido: "${cmd}".${USAGE}`);

  if (!args.prompt || args.prompt === true) fail("Falta --prompt.");
  if (!args.out || args.out === true) fail("Falta --out.");

  // Prompt = preset de marca + lo que pidió el usuario + prohibición de texto.
  const preset = args.raw ? null : PRESETS[args.preset ?? "objeto"];
  if (args.preset && !args.raw && !preset) {
    fail(`Preset desconocido: "${args.preset}". Opciones: ${Object.keys(PRESETS).join(", ")}`);
  }
  const prompt = [preset, args.prompt, args["allow-text"] ? null : NO_TEXT]
    .filter(Boolean)
    .join(" ");

  // Las referencias locales se leen aqui: pasar un data URI de 200 KB por
  // la linea de comandos revienta el limite de argumentos en Windows.
  const refs = [...(args.ref ?? [])];
  for (const file of args["ref-file"] ?? []) {
    const buf = await readFile(resolve(process.cwd(), file));
    const mime = /\.jpe?g$/i.test(file) ? "image/jpeg" : "image/png";
    refs.push(`data:${mime};base64,${buf.toString("base64")}`);
    console.error(`  ref ${file} (${Math.round(buf.length / 1024)} KB)`);
  }

  const n = Number(args.n ?? 1);
  const payload = {
    model: args.model ?? "gemini-3-pro-image-preview",
    prompt,
    size: args.size ?? "1:1",
    resolution: args.resolution ?? "2K",
    n,
    ...(refs.length ? { image_urls: refs } : {}),
  };

  console.error(`→ ${payload.model} · ${payload.size} · ${payload.resolution} · n=${n}`);
  const taskId = await submit(key, payload);
  console.error(`  task ${taskId}`);

  const data = await poll(key, taskId);

  const images = data?.result?.images ?? [];
  if (!images.length) fail(`La tarea terminó sin imágenes:\n${JSON.stringify(data, null, 2)}`);

  const urls = images.flatMap((img) => (Array.isArray(img.url) ? img.url : [img.url]));
  const multi = urls.length > 1;

  for (const [i, url] of urls.entries()) {
    const dest = multi ? args.out.replace(/(\.\w+)?$/, `-${i + 1}$1`) : args.out;
    const bytes = await download(url, resolve(process.cwd(), dest));
    console.log(`✓ ${dest} (${Math.round(bytes / 1024)} KB)`);
  }

  if (data.cost != null) console.error(`  coste ${data.cost} · ${data.actual_time ?? "?"}s`);
}

main().catch((e) => fail(e?.stack ?? String(e)));
