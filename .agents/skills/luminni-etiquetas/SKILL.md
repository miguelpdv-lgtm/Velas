---
name: luminni-etiquetas
description: Diseña y genera etiquetas vectoriales de impresión (10×5 cm) y mockups coherentes para nuevas colecciones de velas LUMINNI, siguiendo las reglas exactas de tipografía, centrado, curva del frasco, color pastel calibrado y estilo de emblemas de la Colección Signature. Úsala siempre que el usuario pida crear etiquetas, diseñar una nueva colección de velas LUMINNI, ajustar planchas de impresión o aplicar nuevas etiquetas a las fotos del sitio.
---

# LUMINNI · Guía y Flujo para Etiquetas de Velas (10 × 5 cm)

Esta skill define el estándar visual, técnico y de producción para diseñar etiquetas de **LUMINNI** en futuras colecciones, manteniendo coherencia total con la Colección Signature (`First Tide` como plantilla maestra).

---

## 1. Especificaciones físicas y entregables de impresión

Toda colección debe generarse en **PDF vectorial** (Playwright/Chromium o vector puro SVG → PDF) y **PNG a 600 DPI** desde un script reproducible (referencia en el repo: `scripts/lib/generar-etiquetas-signature.py`):

1. **Etiqueta individual de imprenta (`*-10x5cm-imprenta.pdf`)**:
   - Corte final: **100 × 50 mm** (`10 × 5 cm`).
   - Sangrado: **3 mm por lado** → tamaño de página **106 × 56 mm**.
   - Marcas de corte finas (`0.18 mm`, `rgba(35,31,32,0.55)`) ubicadas fuera del área útil.
2. **Etiqueta individual a corte exacto (`*-10x5cm-corte-exacto.pdf`)**:
   - Tamaño exacto **100 × 50 mm** a ras, sin marcas (para troquel, plotter o montaje propio).
3. **Plancha Carta (`*-plancha-carta-10x5cm.pdf`)**:
   - Formato **Carta (215.9 × 279.4 mm)**, imprimir al 100% sin escalar.
   - **10 etiquetas por hoja** (2 columnas × 5 filas, celda `102 × 52 mm` con `1 mm` de sangrado y marcas de corte) por cada aroma.
   - Última página: **hoja surtida de prueba** (2 unidades por aroma + swatches con códigos HEX de fondo y acento + pie técnico).
4. **PNGs individuales a 600 DPI (`png/{slug}-10x5cm-600dpi.png`)**:
   - **2504 × 1323 px** (`106 × 56 mm` con 3 mm de sangrado).

---

## 2. Reglas tipográficas innegociables (Plantilla maestra: `First Tide`)

- **Una sola identidad tipográfica y mismos tamaños exactos en toda la colección**, sin importar si el nombre del aroma tiene **1 o 2 palabras** ni cuántas letras tenga.
- **Tinta de texto:** `#231F20` (carbón profundo).
- **Jerarquía y medidas exactas** (sobre el área de corte `100 × 50 mm`):
  - **Wordmark `LUMINNI`**:
    - Altura de mayúscula: **3.08 mm**, ancho ~**28.54 mm**, tracking amplio, trazo firme (`stroke-width ~0.399 pt`).
    - Posición vertical: **5.7 mm** desde el borde superior de corte.
    - *Recomendación:* reutilizar el vector exacto del wordmark de `scripts/lib/etiquetas_vectores_v3.json`.
  - **Título del aroma** (alineado a la izquierda, 1 o 2 líneas):
    - Altura de mayúscula fija: **10.07 mm** en **todas** las etiquetas (estilo serif editorial alta/condensada con trazo de refuerzo `~0.363 pt` para que los trazos finos no desaparezcan en impresión).
    - **Nunca** reducir el tamaño de fuente de un aroma porque sea más largo, ni mezclar fuentes distintas entre etiquetas.
    - Si son 2 líneas: línea 1 a `y ≈ 13.0 mm`, línea 2 a `y ≈ 25.0 mm` (paso vertical `12.0 mm`).
    - Si es 1 línea: centrar verticalmente la altura de mayúscula (excluyendo descendentes como `g`, `p`, `y`) en el eje medio de la banda de título (`cy ≈ 24.1 mm`).
  - **Notas olfativas** (2 a 3 notas separadas por ` · `, ej. `Sal marina · Eucalipto`):
    - Altura de mayúscula fija: **2.73 mm** (trazo `~0.166 pt`).
    - Posición vertical: **5.7 mm** desde el borde inferior de corte (`y ≈ 40.9 mm`).

---

## 3. Composición, márgenes y curva real del frasco

El frasco estándar de LUMINNI es **cilíndrico negro mate** (~64–71 mm de diámetro). La etiqueta `10 × 5 cm` envuelve todo el frente visible:

1. **Bloque de texto a la izquierda, emblema a la derecha.**
2. **Emblema pegado al título (NO separar artificialmente):**
   - Nunca empujar el texto al borde izquierdo y el emblema al borde derecho de una caja fija ancha.
   - Mantener un espacio compacto y natural de **3.0 a 6.0 mm** entre el borde derecho del título y el borde visual izquierdo del emblema.
3. **Bloque completo centrado (`margen_izq === margen_der`):**
   - Calcular el ancho **visual real** del bloque `[texto + emblema]` (midiendo el bounding box renderizado del emblema, no los puntos de control Bézier que pueden sobresalir) y centrar todo el bloque horizontalmente sobre los `100 mm`.
   - En cada etiqueta debe cumplirse `margen_izq == margen_der` con precisión de décima de milímetro.
4. **Zona segura para la curva del frasco:**
   - Mantener el ancho total del bloque entre **62 y 72 mm** (dejando **14 a 19 mm** de fondo pastel limpio a cada lado). Así, al pegarse sobre el frasco curvo, el 100% del texto y el 100% del emblema quedan visibles de frente.

---

## 4. Paleta de color calibrada para impresión adhesiva

- **Pasteles con presencia real de tinta:** evitar pasteles casi blancos, ya que al imprimirse en vinilo o propalcote adhesivo se lavan y pierden identidad. Usar la saturación de `First Tide` como referencia.
- **Un solo color plano de tinta profunda para el emblema** (sin degradados, sin sombras, sin líneas más finas de `0.35 mm`), en armonía tonal con el fondo pastel.
- **Referencia probada (Colección Signature):**
  - `Amber Fall`: fondo `#FED3AA` · emblema `#C34D20`
  - `First Tide`: fondo `#B9D0E2` · emblema `#1A3C8F` *(calibración base)*
  - `Midnight Garden`: fondo `#F9BBB5` · emblema `#98153A`
  - `Afterglow`: fondo `#F0D6B6` · emblema `#583011`

---

## 5. Diseño de emblemas para nuevas colecciones

- **Estilo visual LUMINNI:** silueta limpia, icónica y reconocible al instante, construida en **un solo color plano** mediante **cortes curvos o geométricos en espacio negativo** (ej.: círculo con franjas horizontales, hojas fluidas en cintas, flor esculpida en pétalos negativos).
- **Altura estándar del emblema:** **30 – 35 mm**, centrado verticalmente en la etiqueta.
- **Flujo obligatorio antes de producir el PDF final:**
  1. Cuando se diseñe una figura nueva, crear primero un **selector interactivo en HTML + JavaScript** (usando la skill `generative_ui`) con **4 a 6 propuestas vectoriales** para que el usuario las compare sobre el fondo pastel, en vista frasco negro y junto a las demás etiquetas de la colección.
  2. Solo después de la aprobación del usuario, montar los vectores aprobados en los PDFs finales de `10 × 5 cm`.

---

## 6. Aplicación de etiquetas a las imágenes del sitio web

Cuando el usuario pida regenerar las imágenes de la tienda con las nuevas etiquetas:

- **Frasco canónico idéntico:** usar exactamente el mismo frasco negro mate (mismo ancho, altura y posición) en todos los heros (`2880 × 1066` `.webp`) y fotos de producto (`619 × 619` `.webp`) para que ningún frasco se vea más ancho que otro.
- **Cobertura 100% de borde a borde (CERO márgenes negros laterales):** en una etiqueta `10 × 5 cm`, el papel envuelve todo el frente visible del frasco. Mapear el tramo central visible (`~80 mm` de los `100 mm`) de borde a borde del frasco para que los `10 mm` exteriores de fondo pastel envuelvan naturalmente hacia atrás sin dejar ninguna línea negra a los lados.
- **Curvatura cilíndrica suave y proporción fiel (`1:1`):** usar proyección cilíndrica de lente telefoto (`θ_max ≈ 34°`, `4×` supersampling) con sombreado lateral sutil y altura de banda `bh ≈ bw × 0.785` (~58% de la altura total del frasco, equivalente a una etiqueta real `10 × 5 cm` sobre el frasco LUMINNI). Mantener el arte interior a relación `1:1` centrado verticalmente sobre el fondo pastel continuo para no deformar ni achatar figuras circulares (como el círculo de First Tide).
- **Activos a mantener sincronizados:**
  - `public/signature/{slug}-cover.webp` (heros, ambientación pastel limpia con sombras suaves y props del aroma a la derecha, lado izquierdo libre para texto).
  - `public/signature/{slug}.webp` (fotos cuadradas de producto).
  - `public/signature/coleccion.webp` (los 4 frascos juntos).
  - `public/brand/og-luminni.png`, `src/app/opengraph-image.png`, `src/app/twitter-image.png`.

---

## 7. Checklist de verificación antes de entregar

- [ ] Confirmar con PyMuPDF las dimensiones exactas de los 3 PDFs (`100×50 mm`, `106×56 mm`, `215.9×279.4 mm`) y número de páginas.
- [ ] Confirmar que `LUMINNI`, títulos y notas tienen el **mismo tamaño exacto** en todas las etiquetas de la colección.
- [ ] Confirmar que `margen_izq == margen_der` en todas las etiquetas y que el emblema está pegado al título (`3–6 mm`).
- [ ] Inspeccionar visualmente (renderizando a PNG) la grilla de las etiquetas, la plancha Carta surtida y un zoom 1:1 del frasco (si se generaron imágenes del sitio) para verificar cero márgenes negros y geometría sin distorsión.
- [ ] No hacer `commit` ni `push` a `main` hasta que el usuario lo autorice explícitamente.
