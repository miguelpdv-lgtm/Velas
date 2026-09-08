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
    ~ ornamento ~               filete con rombo central, dibujado a mano
    LUMINNI                      marca, al pie

Los cortes de linea de cada frase estan curados en CITAS para que las lineas
queden equilibradas (lo mismo que en 04-cita-rey y 06-cita-novia). Si el slug
no esta en CITAS, se parte la frase con un reparto automatico que iguala el
largo de las lineas.
"""
from PIL import Image, ImageDraw, ImageFont
import os
import sys

W, H = 2048, 2560
BG = (246, 240, 226)          # crema calida, el papel de los posts de cita
INK = (0, 0, 0)
CENTER_X = W // 2

FONT_PATH = os.path.join(os.path.dirname(__file__), "fonts", "BodoniModa.ttf")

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


def dibujar_ornamento(draw, cx, cy):
    """Filete horizontal partido por un rombo central. Dibujado, no tipografico:
    la Bodoni no trae fleurones y un glyph de otra fuente desentona."""
    r = 19                                  # media diagonal del rombo
    draw.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], fill=INK)
    # Patron simetrico a cada lado, de dentro a afuera: punto, filete, punto, filete, punto.
    for s in (-1, 1):
        draw.ellipse(_dot(cx + s * 50, cy, 6), fill=INK)
        _rule(draw, cx + s * 66, cx + s * 138, cy, 3)
        draw.ellipse(_dot(cx + s * 152, cy, 7), fill=INK)
        _rule(draw, cx + s * 168, cx + s * 250, cy, 2)
        draw.ellipse(_dot(cx + s * 262, cy, 4), fill=INK)


def _dot(x, y, rad):
    return [x - rad, y - rad, x + rad, y + rad]


def _rule(draw, x1, x2, y, thick):
    draw.line([(x1, y), (x2, y)], fill=INK, width=thick)


def grano(img, amplitud=3, paso=1):
    """Grano de pelicula muy leve, para que el crema no se vea plano digital."""
    import random
    rnd = random.Random(7)
    px = img.load()
    for y in range(0, H, paso):
        for x in range(0, W, paso):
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

    img = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(img)

    # 1 · Linea de edicion
    cejilla = "HALLOWEEN 2026 · %02d / 04" % index if index else "HALLOWEEN 2026"
    draw_tracked(draw, CENTER_X, 495, cejilla,
                 variable_font(42, 500, 11), tracking=8)

    # 2 · La frase, Bodoni display. Se busca el mayor cuerpo que quepa: la
    #     linea mas ancha dentro de MAX_ANCHO y el bloque dentro de MAX_ALTO.
    MAX_ANCHO = 1560
    MAX_ALTO = 950
    TRACK = 2
    LEADING = 1.12
    cuerpo = 190
    while cuerpo > 90:
        font = variable_font(cuerpo, 400, 11)
        anchos = [tracked_width(l, font, TRACK) for l in lineas]
        asc, desc = font.getmetrics()
        pitch = int(cuerpo * LEADING)
        alto = pitch * (len(lineas) - 1) + (asc + desc)
        if max(anchos) <= MAX_ANCHO and alto <= MAX_ALTO:
            break
        cuerpo -= 2

    font = variable_font(cuerpo, 400, 11)
    pitch = int(cuerpo * LEADING)
    cy_centro = 1200
    y0 = cy_centro - pitch * (len(lineas) - 1) / 2.0
    for i, linea in enumerate(lineas):
        draw_tracked(draw, CENTER_X, y0 + i * pitch, linea, font, tracking=TRACK)

    bloque_fin = y0 + pitch * (len(lineas) - 1) + font.getmetrics()[0] / 2.0

    # 3 · Ornamento, colgado del final del bloque pero sin subir demasiado
    y_orn = min(max(bloque_fin + 190, 1560), 1700)
    dibujar_ornamento(draw, CENTER_X, int(y_orn))

    # 4 · Marca al pie
    draw_tracked(draw, CENTER_X, 2410, "LUMINNI",
                 variable_font(42, 500, 11), tracking=14)

    grano(img)

    os.makedirs(os.path.dirname(salida), exist_ok=True)
    img.save(salida, "PNG", optimize=True)
    print("%-22s %s -> %s  (cuerpo %d, %d lineas)" % (
        slug, "  ".join(lineas), os.path.basename(salida), cuerpo, len(lineas)))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
