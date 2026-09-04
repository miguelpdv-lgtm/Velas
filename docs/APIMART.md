# Generación de imágenes · Apimart

Todo lo necesario para generar imágenes para LUMINNI, en esta conversación o en
cualquier otra. Si eres un asistente leyendo esto por primera vez: lee entero el
apartado "Reglas" antes de generar nada.

- **Script:** `scripts/apimart.mjs` (Node 22, sin dependencias)
- **Documentación oficial:** https://docs.apimart.ai/ · índice en `/llms.txt`
- **Consola y claves:** https://apimart.ai/keys

---

## Puesta en marcha

La clave vive en `.env.local`, que está cubierto por `.gitignore` (`.env*`).
Nunca se escribe en el repositorio ni se imprime en pantalla.

```bash
echo "APIMART_API_KEY=tu_clave" >> .env.local
node scripts/apimart.mjs balance     # comprueba que la clave sirve, sin gastar
```

`.env.example` documenta la variable con el valor vacío, igual que Bold y Supabase.

---

## Uso

```bash
# Lo habitual
node scripts/apimart.mjs gen \
  --preset objeto \
  --prompt "a sculpted black candle shaped like a skeletal crowned king, autumn leaves" \
  --size 4:5 \
  --out public/objetos/pumpkin-king.png

# Cuatro variantes para elegir
node scripts/apimart.mjs gen --preset personaje --n 4 --prompt "..." --out tmp/novia.png
#   → tmp/novia-1.png … novia-4.png

# Coherencia con una imagen ya generada
node scripts/apimart.mjs gen --ref https://… --prompt "same candle, different angle" --out …

node scripts/apimart.mjs presets     # ver los preámbulos de marca
node scripts/apimart.mjs --help
```

| Opción | Valores | Def. |
|---|---|---|
| `--preset` | `objeto` · `atmosfera` · `personaje` · `proceso` | `objeto` |
| `--model` | `gemini-3-pro-image-preview` · `seedream-4.5` · `gpt-image-2` | gemini-3-pro |
| `--size` | `1:1` `4:5` `9:16` `16:9` `3:4` `4:3` `2:3` `3:2` `21:9` `auto` | `1:1` |
| `--resolution` | `1K` · `2K` · `4K` (seedream no acepta 1K) | `2K` |
| `--n` | 1–15 | 1 |
| `--ref` | URL o `data:image/png;base64,…`, repetible (máx. 14) | — |
| `--raw` | ignora el preset de marca | — |
| `--allow-text` | no añade la prohibición de texto | — |

**Formatos:** Instagram feed `4:5`, cuadrado `1:1`, stories y reels `9:16`,
portadas de colección del sitio `16:9`, ficha de producto `4:5`.

---

## Reglas

**1. La tipografía nunca se genera.** Los modelos deforman las letras y fallan
justo en español — «adónde», «otoño», «Él reina». Además no reproducen la Bodoni
del sitio. Las frases de los personajes y las fichas olfativas se componen en
HTML/SVG a 1080×1080 con la fuente real. La API sirve para el fondo; el texto va
encima. Por eso el script añade siempre `No text, no lettering…` al prompt.

**2. Descarga inmediata, obligatoria.** Las URLs de Apimart **caducan a las 24
horas**. El script ya descarga a disco; no guardes nunca una URL de
`upload.apimart.ai` en el código ni en `collections.ts`.

**3. Prompts en inglés.** Los modelos rinden bastante mejor. El preset ya lo está.

**4. Sin gente reconocible ni marcas.** Los personajes son «la novia perdida», no
un fotograma de una película concreta. Sugerir, no reproducir.

---

## Dirección de arte

Paleta del sitio, en `src/app/globals.css`:

| | |
|---|---|
| Obsidiana (fondo) | `#0C0C0B` |
| Hueso (texto) | `#E9E4DA` |
| Ámbar / acento Halloween | `#BB603B` |
| Acento Christmas | `#6F2F20` |

Registro visual: claroscuro marcado, una sola fuente de luz cálida, paleta
desaturada, grano de película de 35mm, mucho negro vacío, editorial más que
publicitario. Romántico gótico, no terror explícito.

Los cuatro presets de `scripts/apimart.mjs` codifican esto. Léelos con
`node scripts/apimart.mjs presets` antes de escribir un prompt desde cero.

---

## Trabajo pendiente

Las **7 imágenes del sitio son fotos de stock de Unsplash**, cargadas desde su
CDN (`src/lib/collections.ts:34`). Sustituirlas por imágenes propias es la tarea
de mayor impacto, y las mismas sirven para Instagram:

- Portada HALLOWEEN 2026 (`16:9`)
- Portada CHRISTMAS 2026 (`16:9`)
- Pumpkin King · The Lost Bride · The Lonely Creature · Strange Man (`4:5`)

Cada personaje tiene ya `inspiration`, `quote`, `scent` y `notes` en
`collections.ts`: son la materia prima del prompt. Guardar en
`public/objetos/<slug>.png` y cambiar la llamada a `unsplash(...)` por la ruta
local.

---

## Contrato de la API

Base `https://api.apimart.ai/v1` · cabecera `Authorization: Bearer <clave>`.
Todos los modelos comparten un mismo endpoint y un patrón **asíncrono**.

**1 · Enviar** — `POST /v1/images/generations`

```json
{
  "model": "gemini-3-pro-image-preview",
  "prompt": "…",
  "size": "4:5",
  "resolution": "2K",
  "n": 1,
  "image_urls": ["…"]
}
```

```json
{ "code": 200, "data": [{ "status": "submitted", "task_id": "task_01K8SG…" }] }
```

**2 · Consultar** — `GET /v1/tasks/{task_id}?language=es`, cada ~3s.
`status`: `pending` → `processing` → `completed` (o `failed`).

```json
{
  "code": 200,
  "data": {
    "status": "completed",
    "progress": 100,
    "cost": 0.15,
    "actual_time": 19,
    "result": { "images": [{ "url": ["https://upload.apimart.ai/…"], "expires_at": 1763174708 }] }
  }
}
```

La imagen está en `data.result.images[].url[0]` — ojo, `url` es un **array**.

**3 · Descargar** antes de 24h.

**Saldo** — `GET /v1/user/balance` → `{ remain_balance, remain_credits, used_balance }`.

**Errores.** Llegan en el cuerpo (`{ "error": { code, message, type } }`) **incluso
con HTTP 200**, así que hay que mirar el cuerpo y no solo el estado. Códigos:
`401` clave inválida · `402` sin saldo · `429` límite de ritmo · `5xx` fallo del
proveedor, reintentable.

### Modelos

| Modelo | `--model` | Para qué |
|---|---|---|
| Nano Banana Pro | `gemini-3-pro-image-preview` | Por defecto. El más consistente y el mejor siguiendo instrucciones largas. |
| Seedream 4.5 | `seedream-4.5` | Fotorrealismo y textura. Solo 2K/4K. |
| GPT Image 2 | `gpt-image-2` | Alternativa; buen control de composición. |

Hay más (FLUX 2, Imagen 4, Qwen, Grok, Midjourney con su propio flujo de
`imagine`/`upscale`/`variation`). Índice completo:
`https://docs.apimart.ai/_llms/en/api-manual.md`.

---

## Etiquetas completas con gpt-image-2

Las etiquetas de Halloween 2026 salen terminadas de una sola generación:
ilustración, tipografía y composición. Nada se monta encima. Esto contradice
la regla general de arriba —«la tipografía nunca se genera»— y el motivo es
concreto: **gpt-image-2 sí compone texto correctamente**, incluidas las tildes
y la ñ. Los modelos de difusión no. La regla sigue vigente para todos los demás.

    node scripts/apimart.mjs gen --raw --model gpt-image-2 --size 4:5 \
      --resolution 2k --allow-text --prompt "$PROMPT" --out public/etiquetas/full/x.png

`--raw` y `--allow-text` son obligatorios: hay que saltarse el preset de marca
y la prohibición de texto que el script añade por defecto.

### Preámbulo común

> A complete print-ready product label for a luxury artisan candle, vertical
> portrait format, full bleed. LAYOUT, strictly followed: at the very top the
> brand name 'LUMINNI' in small widely letter-spaced elegant high-contrast serif
> capitals. In the center a large striking character silhouette. Below the
> silhouette the product name in large elegant high-contrast serif capitals.
> Under it a thin horizontal hairline rule, then the fragrance name in smaller
> serif. At the very bottom small widely letter-spaced capitals reading
> 'HALLOWEEN 2026'. Style: sophisticated high-end perfume packaging, minimal,
> generous negative space, symmetrical centered composition, crisp perfectly
> legible typography, subtle paper grain, no border frame, no emblem, no logo
> mark, no photograph. IMPORTANT: the fragrance name is Spanish and must be
> spelled EXACTLY as given, including every accent mark and the letter
> n-with-tilde. Do not drop or alter any diacritic.

La última frase no es opcional. Sin ella el modelo deja caer las tildes.

### Por objeto

| Objeto | Color | Silueta |
|---|---|---|
| Pumpkin King | `#C4682F` calabaza | Caballero esquelético altísimo y delgado, traje entallado, manos a la espalda, corona de ramitas, ramas secas a los pies |
| The Lost Bride | `#93AFB4` azul velorio | Novia con vestido desgarrado, velo larguísimo al viento, cabeza inclinada, ramo marchito, un brazo esquelético |
| The Lonely Creature | `#7E9166` musgo | Figura encorvada, pelo revuelto, atuendo de cuero con hebillas, manos de tijeras, zarzas a los pies |
| Strange Man | `#A3AE45` verde ácido | Espíritu caótico, pelo disparado, traje de rayas verticales, brazos abiertos, mitad inferior deshecha en humo |

Fondo negro mate en los cuatro, y todo el arte y la tipografía en el color del
objeto. El texto de cada uno: nombre del producto en capitales y nombre de la
fragancia debajo.

### Nota sobre los personajes

Las siluetas evocan arquetipos de un imaginario con propietario. Los nombres,
el copy y la marca son propios, y los prompts describen el arquetipo, nunca
reproducen un diseño concreto. Es una decisión deliberada, no un descuido:
conviene mantenerla al regenerar.
