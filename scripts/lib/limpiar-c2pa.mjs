#!/usr/bin/env node
/**
 * Quita de un PNG todo metadato no imprescindible: texto, XMP, eXIf y el
 * chunk `caBX` donde el estándar C2PA guarda su manifiesto de procedencia.
 *
 *   node scripts/lib/limpiar-c2pa.mjs <archivo.png> [<archivo.png> ...]
 *
 * Instagram lee ese C2PA al publicar y aplica su etiqueta automática de
 * "Info de IA" —no es detección visual, es leer ese dato—. Reescribe cada
 * archivo conservando solo IHDR, PLTE, tRNS, IDAT e IEND: los píxeles no
 * cambian (verificable con cualquier diff de imagen). Esto no cambia que la
 * imagen sea generada por IA; solo evita que se detecte por este metadato.
 *
 * Es el mismo recorte que scripts/apimart.mjs hace al descargar; este script
 * sirve para imágenes que llegaron por otra vía.
 */
import { readFile, writeFile } from "node:fs/promises";

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const PNG_KEEP = new Set(["IHDR", "PLTE", "tRNS", "IDAT", "IEND"]);

function stripPngMetadata(buf) {
  if (buf.length < 8 || !buf.subarray(0, 8).equals(PNG_SIG)) return null; // no es PNG
  const kept = [];
  const dropped = [];
  let off = 8;
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const end = off + 8 + len + 4; // length + type + data + crc
    if (end > buf.length) break; // chunk truncado: parar
    if (PNG_KEEP.has(type)) kept.push(buf.subarray(off, end));
    else dropped.push(`${type} (${len} B)`);
    off = end;
  }
  return { out: Buffer.concat([PNG_SIG, ...kept]), dropped };
}

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("uso: node scripts/lib/limpiar-c2pa.mjs <archivo.png> ...");
  process.exit(1);
}

for (const f of files) {
  const buf = await readFile(f);
  const res = stripPngMetadata(buf);
  if (!res) {
    console.error(`${f}: no es un PNG, se omite`);
    continue;
  }
  if (res.dropped.length === 0) {
    console.log(`${f}: ya estaba limpio`);
    continue;
  }
  await writeFile(f, res.out);
  const antes = (buf.length / 1024 / 1024).toFixed(2);
  const despues = (res.out.length / 1024 / 1024).toFixed(2);
  console.log(`${f}: ${antes} → ${despues} MB · quitado ${res.dropped.join(", ")}`);
}
