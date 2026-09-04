# -*- coding: utf-8 -*-
"""Iguala el tamano y la posicion del emblema en las cuatro etiquetas.

El modelo compone bien pero no mide: cada emblema sale de un alto distinto.
Aqui se recorta el emblema, se escala al mismo alto en las cuatro y se vuelve
a pegar en la misma posicion. La forma no se toca; solo el tamano y el sitio,
que es justo lo que se pidio.

De paso se aplana el soporte a dos tintas exactas, igual que en las
circulares, para que el pegado no deje costura.
"""
from PIL import Image
import glob, os, sys

BONE = (233, 228, 218)
INK = (12, 12, 11)
LIMPIO, PLENO = 205, 30

# Proporciones de la altura del lienzo, para que sirvan en cualquier formato.
FRAC_ALTO = float(os.environ.get('FRAC_ALTO', 0.309))    # alto del emblema
FRAC_CENTRO = float(os.environ.get('FRAC_CENTRO', 0.324))  # su centro vertical


def aplanar(im):
    """Soporte a hueso exacto, tinta a negro exacto, antialias conservado."""
    g = im.convert('L')
    w, h = im.size
    out = Image.new('RGB', (w, h))
    gp, op = g.load(), out.load()
    for y in range(h):
        for x in range(w):
            v = gp[x, y]
            if v >= LIMPIO:
                a = 0.0
            elif v <= PLENO:
                a = 1.0
            else:
                a = (LIMPIO - v) / float(LIMPIO - PLENO)
            op[x, y] = tuple(int(BONE[i] * (1 - a) + INK[i] * a) for i in range(3))
    return out


def banda_emblema(g, w, h):
    """Segunda banda de tinta contando desde arriba: el emblema."""
    perfil = []
    x0, x1 = int(w * 0.16), int(w * 0.84)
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
    unidos = [t for t in unidos if t[1] - t[0] >= 8]
    return unidos[1]


print('%-22s %-16s %s' % ('objeto', 'alto original', 'alto final'))
# Sin argumentos procesa las cuatro; con argumentos, solo esos archivos.
# Importa: reprocesar una etiqueta ya normalizada la vuelve a remuestrear.
objetivos = sys.argv[1:] or sorted(glob.glob('public/etiquetas/vertical/*.png'))

for f in objetivos:
    im = aplanar(Image.open(f).convert('RGB'))
    w, h = im.size
    g = im.convert('L')
    ALTO_OBJETIVO = int(h * FRAC_ALTO)
    CENTRO_Y = int(h * FRAC_CENTRO)
    y0, y1 = banda_emblema(g, w, h)
    y0, y1 = max(0, y0 - 8), min(h, y1 + 8)

    xs = [x for y in range(y0, y1, 2) for x in range(int(w * 0.14), int(w * 0.86), 2)
          if g.getpixel((x, y)) < 120]
    x0, x1 = max(0, min(xs) - 8), min(w, max(xs) + 8)

    emblema = im.crop((x0, y0, x1, y1))
    alto = emblema.height
    escala = ALTO_OBJETIVO / float(alto)
    nuevo = emblema.resize((max(1, int(emblema.width * escala)), ALTO_OBJETIVO), Image.LANCZOS)

    # borra la banda original y pega el emblema escalado con su propia mascara
    im.paste(BONE, (0, y0, w, y1))
    px = w // 2 - nuevo.width // 2
    py = CENTRO_Y - ALTO_OBJETIVO // 2
    mask = nuevo.convert('L').point(lambda v: 255 if v < LIMPIO else 0)
    suave = nuevo.convert('L').point(lambda v: 0 if v >= LIMPIO else int(255 * (LIMPIO - v) / (LIMPIO - PLENO)) if v > PLENO else 255)
    im.paste(nuevo, (px, py), suave)

    im.save(f, 'PNG', optimize=True)
    print('%-22s %-16d %d' % (os.path.basename(f)[:-4], alto, ALTO_OBJETIVO))
