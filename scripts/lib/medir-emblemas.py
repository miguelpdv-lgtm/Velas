# -*- coding: utf-8 -*-
"""Mide la caja del emblema en cada etiqueta.

El emblema vive entre la linea LUMINNI y la palabra THE. Se localiza la
banda vacia de hueso que hay encima y debajo para acotar la busqueda, y
dentro se mide la caja de tinta.
"""
from PIL import Image
import glob, os, sys

CARP = sys.argv[1] if len(sys.argv) > 1 else 'public/etiquetas/bn'


def filas_con_tinta(g, w, h, x0, x1):
    """Para cada fila, cuantos pixeles de tinta hay."""
    return [(y, sum(1 for x in range(x0, x1, 3) if g.getpixel((x, y)) < 120))
            for y in range(int(h * 0.05), int(h * 0.72), 2)]


def bandas_de_texto(perfil, ancho_min):
    """Tramos con tinta separados por hueco: LUMINNI, emblema, THE..."""
    tramos, ini = [], None
    for y, n in perfil:
        if n > 0 and ini is None:
            ini = y
        elif n == 0 and ini is not None:
            tramos.append((ini, y))
            ini = None
    if ini is not None:
        tramos.append((ini, perfil[-1][0]))
    # une tramos separados por menos de 14 px (interlineado del dibujo)
    unidos = []
    for a, b in tramos:
        if unidos and a - unidos[-1][1] < 14:
            unidos[-1] = (unidos[-1][0], b)
        else:
            unidos.append((a, b))
    return [t for t in unidos if t[1] - t[0] >= ancho_min]


print('%-22s %-12s %-10s %-10s %s' % ('objeto', 'lienzo', 'alto', 'ancho', 'centro y'))
datos = []
for f in sorted(glob.glob(CARP + '/*.png')):
    im = Image.open(f).convert('RGB')
    w, h = im.size
    g = im.convert('L')
    x0, x1 = int(w * 0.16), int(w * 0.84)
    perfil = filas_con_tinta(g, w, h, x0, x1)
    bandas = bandas_de_texto(perfil, 8)
    # la primera banda es LUMINNI; la segunda, el emblema
    if len(bandas) < 2:
        print('%-22s no se pudo acotar' % os.path.basename(f))
        continue
    ey0, ey1 = bandas[1]
    xs = [x for y in range(ey0, ey1, 2) for x in range(x0, x1, 2)
          if g.getpixel((x, y)) < 120]
    datos.append((os.path.basename(f)[:-4], w, h, ey0, ey1, min(xs), max(xs)))
    print('%-22s %-12s %-10d %-10d %d' % (
        os.path.basename(f)[:-4], '%dx%d' % (w, h), ey1 - ey0, max(xs) - min(xs), (ey0 + ey1) // 2))

altos = [d[4] - d[3] for d in datos]
centros = [(d[3] + d[4]) // 2 for d in datos]
print()
print('alto emblema  : min %d  max %d  dispersion %.0f%%' % (
    min(altos), max(altos), 100.0 * (max(altos) - min(altos)) / max(altos)))
print('centro vertical: min %d  max %d  desviacion %d px' % (
    min(centros), max(centros), max(centros) - min(centros)))
