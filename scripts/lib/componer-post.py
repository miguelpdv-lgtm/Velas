# -*- coding: utf-8 -*-
"""Compone un post de personaje pegando el emblema EXACTO de su etiqueta.

El modelo, si se le pide el personaje, lo redibuja: sale una ilustracion
parecida pero distinta, y entonces el cliente ve dos dibujos del mismo
personaje, uno en el feed y otro en el producto. Aqui no se le pide que lo
dibuje. Se genera solo el marco tipografico, con el centro vacio, y encima
se pega recortado el emblema de la etiqueta.

    python scripts/lib/componer-post.py <slug> <marco> <salida>

El pegado usa la luminancia como mascara, asi que solo viaja la tinta y no
queda costura contra el hueso del fondo.
"""
from PIL import Image
import sys, os

BONE = (233, 228, 218)
LIMPIO, PLENO = 205, 30

# Cuanto del hueco libre del marco ocupa el emblema, de alto y de ancho.
OCUPA_ALTO = 0.86
OCUPA_ANCHO = 0.74


def banda_emblema(g, w, h):
    """Segunda banda de tinta de la etiqueta contando desde arriba."""
    x0, x1 = int(w * 0.16), int(w * 0.84)
    perfil = []
    for y in range(int(h * 0.05), int(h * 0.72), 2):
        n = sum(1 for x in range(x0, x1, 3) if g.getpixel((x, y)) < 120)
        perfil.append((y, n))
    tramos, ini = [], None
    for y, n in perfil:
        if n > 0 and ini is None:
            ini = y
        elif n == 0 and ini is not None:
            tramos.append((ini, y)); ini = None
    if ini is not None:
        tramos.append((ini, perfil[-1][0]))
    unidos = []
    for a, b in tramos:
        if unidos and a - unidos[-1][1] < 14:
            unidos[-1] = (unidos[-1][0], b)
        else:
            unidos.append((a, b))
    return [t for t in unidos if t[1] - t[0] >= 8][1]


def main(slug, marco_path, salida):
    etiqueta = Image.open('public/etiquetas/vertical/%s.png' % slug).convert('RGB')
    ew, eh = etiqueta.size
    g = etiqueta.convert('L')

    y0, y1 = banda_emblema(g, ew, eh)
    y0, y1 = max(0, y0 - 10), min(eh, y1 + 10)
    xs = [x for y in range(y0, y1, 2) for x in range(int(ew * 0.14), int(ew * 0.86), 2)
          if g.getpixel((x, y)) < 120]
    x0, x1 = max(0, min(xs) - 10), min(ew, max(xs) + 10)
    emblema = etiqueta.crop((x0, y0, x1, y1))

    marco = Image.open(marco_path).convert('RGB')
    mw, mh = marco.size

    # Se busca en el marco la banda vacia mas alta y se centra ahi el
    # emblema. Detectarla evita colocar a ciegas cuando el marco cambia
    # -por ejemplo al anadirle el signo de interrogacion debajo-.
    mg = marco.convert('L')
    vacias, ini = [], None
    for y in range(mh):
        hay = any(mg.getpixel((x, y)) < 150 for x in range(0, mw, 6))
        if not hay and ini is None:
            ini = y
        elif hay and ini is not None:
            vacias.append((ini, y)); ini = None
    if ini is not None:
        vacias.append((ini, mh))
    hueco = max(vacias, key=lambda t: t[1] - t[0])
    hy0, hy1 = hueco
    libre_alto = int((hy1 - hy0) * OCUPA_ALTO)
    libre_ancho = int(mw * OCUPA_ANCHO)

    escala = min(libre_alto / float(emblema.height), libre_ancho / float(emblema.width))
    ancho, alto = int(emblema.width * escala), int(emblema.height * escala)
    emblema = emblema.resize((ancho, alto), Image.LANCZOS)
    centro_y = (hy0 + hy1) // 2

    gris = emblema.convert('L')
    mascara = gris.point(
        lambda v: 0 if v >= LIMPIO else (255 if v <= PLENO
                  else int(255 * (LIMPIO - v) / (LIMPIO - PLENO))))
    px = mw // 2 - ancho // 2
    py = centro_y - alto // 2
    marco.paste(emblema, (px, py), mascara)
    marco.save(salida, 'PNG', optimize=True)
    print('%-22s emblema %dx%d en (%d,%d) sobre %dx%d -> %s' % (
        slug, ancho, alto, px, py, mw, mh, os.path.basename(salida)))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3])
