# -*- coding: utf-8 -*-
"""Compone un post de cita: la frase de un personaje en tipografia, sin fondo generado.

    python scripts/lib/componer-cita.py <slug> <salida.png>
    python scripts/lib/componer-cita.py the-lonely-creature public/instagram/08-cita-creature.png

Formato 2048x2560 (4:5, feed vertical de Instagram), igual que el resto de
posts. La tipografia NUNCA se genera con la API -deforma las tildes y no es
la Bodoni del sitio- asi que se compone aqui, determinista, con la fuente
real embebida en scripts/lib/fonts/BodoniModa.ttf (SIL OFL).

Pila, de arriba a abajo, centrada:

    HALLOWEEN 2026 · 0N / 04     linea de edicion, capitales muy espaciadas
    LA FRASE DEL PERSONAJE       Bodoni display, capitales, en varias lineas
    ~ divisor ~                 el de la etiqueta del personaje, recortado
    LUMINNI                      marca, al pie

El texto se dibuja a 4x y se reduce con LANCZOS: la Bodoni de titular es de
mucho contraste y sus filetes finos (1-2 px al tamano final) se perderian
si se rasterizaran directos. A 4x sobreviven como linea gris de 2-3 px,
que es como se ven los posts ya publicados.

El divisor no se dibuja: cada personaje tiene el suyo en su etiqueta
(Stickers/*.svg -> public/etiquetas/final/<slug>-hueso.png) y se recorta de
ahi con mascara por luminancia, igual que componer-post.py con el emblema.
Si la etiqueta no esta rasterizada, cae a un filete de reserva.
"""
from PIL import Image, ImageDraw, ImageFont
import os
import sys

W, H = 2048, 2560             # tamano final del post
SS = 6                        # supermuestreo para los filetes finos de la Bodoni
WK, HK = W * SS, H * SS       # lienzo de trabajo

BG = (246, 240, 226)          # crema calida, el papel de los posts de cita
INK = (0, 0, 0)
CENTER_X = WK // 2

FONT_PATH = os.path.join(os.path.dirname(__file__), "fonts", "BodoniModa.ttf")

# Cada personaje tiene su propio divisor en la etiqueta (Stickers/*.svg,
# rasterizados a public/etiquetas/final/). El post de cita usa EXACTAMENTE
# ese, recortado del PNG de la etiqueta -no uno dibujado-, igual que
# componer-post.py hace con el emblema.
LABEL_DIR = "public/etiquetas/final"
DIVISOR_ANCHO = 545 * SS      # ancho al que se lleva el divisor en el post
LIMPIO, PLENO = 205, 30       # rampa de la mascara por luminancia

# Frase real de cada personaje (collections.ts) y su corte de linea curado.
# "|" separa lineas. El indice es su puesto en la coleccion (0N / 04).
CITAS = {
    "pumpkin-king": {
        "index": 1,
        "lineas": "ÉL REINA | DONDE EL OTOÑO | NUNCA TERMINA",
    },
    "the-lost-bride": {
        "index": 2,
        "lineas": "DEJÓ LAS LUCES | ENCENDIDAS | POR ALGUIEN QUE | NUNCA LLEGÓ",
    },
    "the-lonely-creature": {
        "index": 3,
        "lineas": "APRENDIÓ A | RECONOCER | LOS PASOS QUE | NUNCA REGRESAN",
    },
    "strange-man": {
        "index": 4,
        "lineas": "NADIE SABE | ADÓNDE VA CUANDO | SE APAGA LA VELA",
    },
}

# Frase completa, por si hace falta el reparto automatico.
FRASES = {
    "pumpkin-king": "Él reina donde el otoño nunca termina",
    "the-lost-bride": "Dejó las luces encendidas por alguien que nunca llegó",
    "the-lonely-creature": "Aprendió a reconocer los pasos que nunca regresan",
    "strange-man": "Nadie sabe adónde va cuando se apaga la vela",
}


def variable_font(size, weight, opsz):
    f = ImageFont.truetype(FONT_PATH, size)
    f.set_variation_by_axes([weight, opsz])
    return f


def tracked_width(text, font, tracking):
    if not text:
        return 0.0
    return sum(font.getlength(ch) for ch in text) + tracking * (len(text) - 1)


def draw_tracked(draw, cx, cy, text, font, tracking, fill=INK):
    """Escribe 'text' centrado en (cx, cy) anadiendo 'tracking' px entre letras."""
    total = tracked_width(text, font, tracking)
    x = cx - total / 2.0
    asc, desc = font.getmetrics()
    y = cy - (asc + desc) / 2.0
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill)
        x += font.getlength(ch) + tracking


def reparto_automatico(frase, objetivo=3):
    """Parte una frase en 'objetivo' lineas igualando el largo de cada una."""
    palabras = frase.upper().split()
    total = sum(len(p) for p in palabras) + len(palabras) - 1
    ancho = total / objetivo
    lineas, actual = [], ""
    for p in palabras:
        tentativa = (actual + " " + p).strip()
        if actual and len(tentativa) > ancho and len(lineas) < objetivo - 1:
            lineas.append(actual)
            actual = p
        else:
            actual = tentativa
    if actual:
        lineas.append(actual)
    return lineas


def recorta_divisor(slug):
    """Recorta el divisor de la etiqueta del personaje. Devuelve un RGB
    ajustado a la tinta, o None si no esta la etiqueta rasterizada."""
    ruta = os.path.join(LABEL_DIR, "%s-hueso.png" % slug)
    if not os.path.exists(ruta):
        return None
    rgb = Image.open(ruta).convert("RGB")
    g = rgb.convert("L")
    lw, lh = g.size
    px = g.load()

    # Perfil de tinta en la columna central (evita el marco y las esquinas).
    x0, x1 = int(lw * 0.28), int(lw * 0.72)
    perfil = [sum(1 for x in range(x0, x1, 3) if px[x, y] < 110) for y in range(lh)]
    bandas, ini = [], None
    for y, n in enumerate(perfil):
        if n >= 2 and ini is None:
            ini = y
        elif n < 2 and ini is not None:
            bandas.append((ini, y)); ini = None
    if ini is not None:
        bandas.append((ini, lh))

    # El divisor: la banda con mas tinta por fila entre el nombre y la nota
    # olfativa, es decir con el centro entre el 72% y el 82% del alto.
    cand = [(a, b) for a, b in bandas
            if b - a >= 8 and 0.72 <= (a + b) / 2 / lh <= 0.82]
    if not cand:
        return None
    a, b = max(cand, key=lambda t: max(perfil[t[0]:t[1]]))
    ya, yb = max(0, a - 8), min(lh, b + 8)

    # Ancho real del divisor (los filetes y puntos salen de la columna central).
    wx0, wx1 = int(lw * 0.06), int(lw * 0.94)
    xs = [x for y in range(ya, yb) for x in range(wx0, wx1, 2) if px[x, y] < 110]
    if not xs:
        return None
    xa, xb = max(0, min(xs) - 12), min(lw, max(xs) + 12)
    return rgb.crop((xa, ya, xb, yb))


def pega_divisor(img, slug, cx, cy):
    """Pega el divisor del personaje centrado en (cx, cy). Solo viaja la tinta
    -mascara por luminancia-, asi no queda costura contra el crema del post."""
    crop = recorta_divisor(slug)
    if crop is None:
        return False
    escala = DIVISOR_ANCHO / float(crop.width)
    ancho, alto = DIVISOR_ANCHO, max(1, int(round(crop.height * escala)))
    crop = crop.resize((ancho, alto), Image.LANCZOS)
    gris = crop.convert("L")
    mascara = gris.point(
        lambda v: 0 if v >= LIMPIO else (255 if v <= PLENO
                  else int(255 * (LIMPIO - v) / (LIMPIO - PLENO))))
    img.paste(crop, (int(cx - ancho / 2), int(cy - alto / 2)), mascara)
    return True


def dibujar_ornamento(draw, cx, cy):
    """Reserva: si falta la etiqueta rasterizada, un filete con rombo central."""
    u = SS
    r = 19 * u
    draw.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], fill=INK)
    for s in (-1, 1):
        draw.ellipse(_dot(cx + s * 50 * u, cy, 6 * u), fill=INK)
        _rule(draw, cx + s * 66 * u, cx + s * 138 * u, cy, 3 * u)
        draw.ellipse(_dot(cx + s * 152 * u, cy, 7 * u), fill=INK)
        _rule(draw, cx + s * 168 * u, cx + s * 250 * u, cy, 2 * u)
        draw.ellipse(_dot(cx + s * 262 * u, cy, 4 * u), fill=INK)


def _dot(x, y, rad):
    return [x - rad, y - rad, x + rad, y + rad]


def _rule(draw, x1, x2, y, thick):
    draw.line([(x1, y), (x2, y)], fill=INK, width=int(thick))


def grano(img, amplitud=3):
    """Grano de pelicula muy leve, sobre la imagen ya reducida a tamano final."""
    import random
    rnd = random.Random(7)
    px = img.load()
    for y in range(H):
        for x in range(W):
            d = rnd.randint(-amplitud, amplitud)
            r, g, b = px[x, y]
            px[x, y] = (_c(r + d), _c(g + d), _c(b + d))


def _c(v):
    return 0 if v < 0 else 255 if v > 255 else v


def main(slug, salida):
    if slug in CITAS:
        index = CITAS[slug]["index"]
        lineas = [s.strip() for s in CITAS[slug]["lineas"].split("|")]
    else:
        if slug not in FRASES:
            raise SystemExit("slug desconocido: %s" % slug)
        index = 0
        lineas = reparto_automatico(FRASES[slug], objetivo=3)

    img = Image.new("RGB", (WK, HK), BG)
    draw = ImageDraw.Draw(img)

    # 1 · Linea de edicion. Bodoni de texto (opsz baja) para que a ese cuerpo
    #     los filetes no desaparezcan.
    cejilla = "HALLOWEEN 2026 · %02d / 04" % index if index else "HALLOWEEN 2026"
    draw_tracked(draw, CENTER_X, 452 * SS, cejilla,
                 variable_font(41 * SS, 500, 12), tracking=8 * SS)

    # 2 · La frase, Bodoni de titular (opsz alta = mucho contraste, como el
    #     sitio y los posts publicados). Se busca el mayor cuerpo que quepa.
    #     Mas interlineado cuando son cuatro lineas, como en los posts hechos.
    MAX_ANCHO = 1520 * SS
    MAX_ALTO = 1120 * SS
    TRACK = 3 * SS
    LEADING = 1.09 if len(lineas) <= 3 else 1.17
    cuerpo = 190 * SS
    while cuerpo > 90 * SS:
        font = variable_font(cuerpo, 400, 96)
        anchos = [tracked_width(l, font, TRACK) for l in lineas]
        asc, desc = font.getmetrics()
        pitch = int(cuerpo * LEADING)
        alto = pitch * (len(lineas) - 1) + (asc + desc)
        if max(anchos) <= MAX_ANCHO and alto <= MAX_ALTO:
            break
        cuerpo -= 2 * SS

    font = variable_font(cuerpo, 400, 96)
    pitch = int(cuerpo * LEADING)
    cy_centro = 1215 * SS
    y0 = cy_centro - pitch * (len(lineas) - 1) / 2.0
    for i, linea in enumerate(lineas):
        draw_tracked(draw, CENTER_X, y0 + i * pitch, linea, font, tracking=TRACK)

    bloque_fin = y0 + pitch * (len(lineas) - 1) + font.getmetrics()[0] / 2.0

    # 3 · Divisor del personaje, colgado del final del bloque sin subir demasiado
    y_orn = min(max(bloque_fin + 165 * SS, 1560 * SS), 1720 * SS)
    if not pega_divisor(img, slug, CENTER_X, int(y_orn)):
        dibujar_ornamento(draw, CENTER_X, int(y_orn))

    # 4 · Marca al pie
    draw_tracked(draw, CENTER_X, 2388 * SS, "LUMINNI",
                 variable_font(41 * SS, 500, 12), tracking=14 * SS)

    img = img.resize((W, H), Image.LANCZOS)
    grano(img)

    os.makedirs(os.path.dirname(salida), exist_ok=True)
    img.save(salida, "PNG", optimize=True)
    print("%-22s %s -> %s  (cuerpo %d, %d lineas)" % (
        slug, "  ".join(lineas), os.path.basename(salida),
        cuerpo // SS, len(lineas)))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
