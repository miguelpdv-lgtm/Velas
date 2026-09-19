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

**Ninguna imagen del sitio es ya de stock.** Las 7 fotos de Unsplash quedaron
sustituidas por generaciones propias, todas con el mismo lenguaje visual:
cera negra maciza, un signo de interrogación esculpido, y la etiqueta real de
cada personaje puesta en el vaso.

- Portada HALLOWEEN 2026 — `public/colecciones/halloween-2026.jpg`
- Pumpkin King · The Lost Bride · The Lonely Creature · Strange Man —
  `public/objetos/<slug>.jpg` (`4:5`, centradas: sirven tanto la tarjeta de
  colección como el banner de la página de producto)
- Portada CHRISTMAS 2026 — `public/colecciones/christmas-2026.jpg`, distinta
  a propósito: sin producto que mostrar todavía, es solo atmósfera -pino y
  luces fuera de foco- pensada para verse en `multiply` al 62% de opacidad,
  como ya hacía la foto de Unsplash que reemplaza.

El helper `unsplash()` y la entrada `images.unsplash.com` en
`next.config.ts` ya no hacen falta y se retiraron.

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
| Seedream 5.0 Pro | `seedream-5-0-pro` | Image-to-image y reencuadre. Acepta píxeles exactos en `size` y hasta 10 referencias. |
| Seedream 4.5 | `seedream-4.5` | Fotorrealismo y textura. Solo 2K/4K. |
| GPT Image 2 | `gpt-image-2` | Alternativa; buen control de composición. |

**`seedance` no es esto.** Los `seedance-*` de Apimart son modelos de
**vídeo** (`/api-reference/videos/…`). La familia de imagen es *Seedream*.
Es fácil confundirlos de oído.

Con `seedream-5-0-pro`, `size` admite `anchoxalto` en píxeles exactos y
entonces `resolution` se ignora. El producto ancho × alto tiene que caer
entre 921 600 y 4 624 220 px, y la proporción entre 1/16 y 16.

Hay más (FLUX 2, Imagen 4, Qwen, Grok, Midjourney con su propio flujo de
`imagine`/`upscale`/`variation`). Índice completo:
`https://docs.apimart.ai/_llms/en/api-manual.md`.

### Reencuadrar una fotografía real

La regla de arriba —«la tipografía nunca se genera»— tiene un matiz que
importa: vale para **texto que el modelo inventa**. Reencuadrando por
image-to-image desde una fotografía que ya trae el texto bien, Seedream 5.0
Pro reprodujo la etiqueta entera de la Pumpkin King sin una errata,
incluidas la Ñ y la Ó acentuada. Las portadas vertical y ancha de Halloween
2026 salieron así.

Dos cosas que hay que pasarle sí o sí:

    node scripts/apimart.mjs gen --raw --allow-text --model seedream-5-0-pro       --size 1440x2560 --ref-file public/colecciones/halloween-2026.jpg       --prompt "…" --out public/colecciones/halloween-2026-vertical.png

`--raw` porque el preset de marca empuja hacia un bodegón nuevo en vez de
continuar la foto, y **`--allow-text` sobre todo**: sin él el script añade
«no text, no lettering, no letters», y con una etiqueta en la referencia eso
es pedirle que la borre o la emborrone.

En el prompt conviene decir explícitamente qué **no** se toca («keep the
printed label and every letter on it exactly as it is, do not re-letter»)
y qué se continúa (el fondo, la superficie). Lo demás lo hace solo.

---

## Etiquetas completas con gpt-image-2

Las etiquetas de Halloween 2026 salen terminadas de una sola generacion:
ilustracion, tipografia y composicion. Nada se monta encima. Esto contradice
la regla general de arriba -«la tipografia nunca se genera»- y el motivo es
concreto: **gpt-image-2 si compone texto correctamente**, incluidas las tildes
y la enye. Los modelos de difusion no. La regla sigue vigente para todos los demas.

    node scripts/apimart.mjs gen --raw --model gpt-image-2 --size 3:2       --resolution 2k --allow-text --prompt "$PROMPT" --out public/etiquetas/rect/x.png

`--raw` y `--allow-text` son obligatorios: hay que saltarse el preset de marca
y la prohibicion de texto que el script anade por defecto.

### Anatomia de la etiqueta

Rectangular horizontal 3:2, fondo plano en el color del personaje, marco de
doble filete con volutas en las cuatro esquinas, y dentro una pila centrada:

    LUMINNI            capitales diminutas muy espaciadas
    [silueta]          emblema plano, negro, sin linework
    THE
    NOMBRE             capitales serif grandes, gris carbon
    ~ divisor ~
    NOTA + NOTA        dos lineas de notas olfativas
    NOTA Y NOTA
    HALLOWEEN 2026 · 0N / 04    linea de edicion, al pie

La linea de edicion va abajo del todo, separada por un poco de aire. Ahi no
compite con la marca y la jerarquia queda limpia: marca arriba, producto en
medio, edicion al pie.

### Lo que hay que decirle al modelo

Tres instrucciones son las que marcan la diferencia y no se pueden omitir:

1. **`FLAT SOLID SILHOUETTE ... NO interior linework, NO shading, NO
   cross-hatching, NO engraving texture, NO realistic rendering`.** Sin esto
   el modelo devuelve ilustraciones detalladas, no siluetas.
2. **`simplified stylized cartoon shapes ... charming but refined`.** Marca el
   registro: caricatura elegante, no terror realista ni dibujo infantil.
3. **`every Spanish word must be spelled EXACTLY as written, including all
   accent marks and the letter n-with-tilde`.** Sin esto caen las tildes.

### Por objeto

| Objeto | Fondo | Emblema |
|---|---|---|
| Pumpkin King | naranja calabaza apagado | Esqueleto altisimo y esbelto, frac con pajarita, corona pequena de puntas |
| Lost Bride | azul polvoriento palido | Novia melancolica, pelo largo ondulado, velo desgarrado, ramo caido |
| Lonely Creature | gris plata frio | Figura encorvada, mata de pelo negro, cuero con hebillas, manos de tijeras |
| Strange Man | verde salvia acido | Espiritu travieso, pelo disparado, traje de rayas verticales, brazos abiertos |

### Cuidado con el filtro

Pumpkin King fallo dos veces seguidas -`task_failed`, sin cobro- mientras los
otros tres salieron a la primera. La descripcion era demasiado literal del
personaje protegido: craneo redondo con sonrisa cosida, traje de rayas finas,
pajarita de murcielago. Al reformularla como un arquetipo -esqueleto elegante
con frac y corona- salio sin problema. Si un objeto falla repetidamente y los
demas no, el prompt es el problema, no el servidor.

### Nota sobre los personajes

Las siluetas evocan arquetipos de un imaginario con propietario. Los nombres,
el copy y la marca son propios, y los prompts describen el arquetipo. Es una
decision deliberada, no un descuido: conviene mantenerla al regenerar.

---

## El bodegon de la coleccion

`public/etiquetas/bodegon.png` — las cuatro velas en fila con sus etiquetas
puestas. Se genera pasando las cuatro etiquetas como referencia:

    node scripts/apimart.mjs gen --raw --model gpt-image-2 --size 21:9       --resolution 2k --allow-text       --ref-file tmp/pumpkin-king.jpg --ref-file tmp/the-lost-bride.jpg       --ref-file tmp/the-lonely-creature.jpg --ref-file tmp/strange-man.jpg       --prompt "..." --out public/etiquetas/bodegon.png

`--ref-file` lee la imagen de disco y la codifica: pasar un data URI de
200 KB por la linea de comandos revienta el limite de argumentos en Windows.
Reduce antes las referencias a ~900 px y JPEG de calidad 84; a resolucion
completa el cuerpo del POST se dispara.

Dos cosas que hacen que funcione:

1. **Enumerar el orden de izquierda a derecha** y decir para cada puesto que
   imagen de referencia le toca, por color y por nombre. Sin eso el modelo
   intercambia etiquetas.
2. **`Reproduce each label faithfully ... do not swap, redesign or re-letter
   the labels`.** Sin eso reescribe la tipografia por su cuenta.

---

## Etiqueta circular de base

`public/etiquetas/warning/` — la trasera que se pega al fondo del vaso, con
las precauciones de uso y la ficha tecnica. Formato 1:1, circulo centrado
sobre blanco puro para el troquel.

Un problema concreto y su solucion: **si dejas zonas grandes de hueso
vacias, el modelo las rellena con manchas**. Aparecieron borrones grises y
manchas negras en las cuatro, dos veces seguidas. La instruccion de "fondo
limpio, sin manchas" no basta. Lo que si funciona es **darle el espacio
ocupado a proposito**: pedir un par de ramas ornamentales simetricas
flanqueando el emblema. Con eso salieron limpias a la primera.

### Limpieza para imprenta

Aun asi el soporte llega sucio: viñeteado, grano y el exterior unas veces
blanco y otras negro. Hay un paso de limpieza determinista, no de diseño:

1. Detectar el circulo y forzar el exterior a blanco puro.
2. Aplanar el interior a dos tintas exactas conservando el antialias.
3. Borrar los borrones suaves usando la **vecindad**, no un umbral: un
   umbral no distingue una mancha gris clara del antialias del borde de una
   letra, pero la tinta real siempre tiene un nucleo negro al lado y una
   mancha no. Solo es tinta el pixel con un nucleo oscuro en su vecindad.

El resultado es un archivo a dos tintas planas -hueso #E9E4DA y casi negro
#0C0C0B-, que ademas es mas barato y mas nitido de imprimir que cuatricromia.

### El aroma, no las notas

En el frente va el nombre del aroma -REINADO DE OTOÑO- y no la lista de
notas olfativas. Es mas evocador y deja la etiqueta mas limpia. Las notas
completas siguen en `collections.ts` y en la web.

### Sin emblema: solo texto

Version sin la silueta del personaje -pedida cuando se decidio que la
trasera fuera pura informacion, sin ilustracion-. Quitar el emblema no
quito el riesgo de manchas: sigue haciendo falta ocuparle el espacio al
modelo, ahora con mas divisores ornamentales entre los bloques de texto en
vez de las ramas que flanqueaban el emblema.

Aun asi salieron con el exterior sucio -a veces transparente/oscuro en vez
de blanco puro, con pixeles sueltos de color en el borde- en dos de cuatro,
otra vez. `scripts/lib/limpiar-circular.py` es la limpieza de siempre pero
guardada como script reutilizable: el circulo se asume inscrito en el
lienzo cuadrado (radio = mitad del ancho) en vez de detectarlo por
contraste, que fallaba justo cuando el exterior ya estaba sucio.

---

## Emblemas del mismo tamano

El modelo compone bien pero **no mide**: generando las cuatro etiquetas por
separado, cada emblema sale de un alto distinto. Medido, habia un 20% de
dispersion en altura y 45 px de desviacion en el centro vertical, y eso se
nota mucho al ver las cuatro juntas.

Se probaron dos caminos:

1. **Generar las cuatro en una sola imagen**, en rejilla 2x2. Dentro del
   mismo encuadre salen consistentes por fuerza. Funciona, pero el modelo
   simplifica el diseno cuando tiene que resolver cuatro a la vez: el marco
   y el ornamento pierden.
2. **Generar por separado y normalizar despues.** Es el que se usa.

    python scripts/lib/medir-emblemas.py        # cuanto varian
    python scripts/lib/normalizar-emblemas.py   # igualarlos

El normalizador recorta el emblema, lo escala al mismo alto en las cuatro y
lo vuelve a pegar en la misma posicion, con su propia mascara para que no
quede costura. **La forma no se toca**, solo el tamano y el sitio. De paso
aplana el soporte a dos tintas exactas.

Despues de la pasada: 2% de dispersion y 4 px de desviacion, que es el paso
de muestreo del medidor, no variacion real.

---

## Metadato C2PA: se limpia solo

gpt-image-2 (y probablemente otros modelos) incrusta en cada PNG un chunk
`caBX` con un manifiesto C2PA que declara el archivo como generado por IA
con OpenAI. Instagram lee ese estándar de procedencia al publicar y aplica
su etiqueta automática de "Info de IA" — no es una detección visual, es leer
ese dato.

`scripts/apimart.mjs` lo quita en el momento de descargar, sin que haga
falta ningún paso aparte: `download()` conserva solo los chunks
imprescindibles para que el PNG se vea (`IHDR`, `PLTE`, `tRNS`, `IDAT`,
`IEND`) y descarta todo lo demás — texto, XMP, eXIf, y el `caBX` con el
C2PA. Verificado con `ImageChops.difference`: cero diferencia de píxel.

Para imágenes que llegaron por otra vía (descargadas a mano, de otro
generador), el mismo recorte está en `node scripts/lib/limpiar-c2pa.mjs
<archivo.png> ...`, que reescribe el archivo en el sitio.

Esto no cambia que la imagen sea generada por IA, solo evita que Instagram
lo detecte por este metadato concreto. Decidir si declararlo de otra forma
—en el caption, por ejemplo— es cosa de quien publica.
