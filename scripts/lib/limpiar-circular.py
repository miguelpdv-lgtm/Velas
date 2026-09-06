# -*- coding: utf-8 -*-
"""Limpieza determinista de las etiquetas circulares de base.

El modelo compone bien el texto pero ensucia el soporte: el exterior del
circulo no siempre sale blanco puro (a veces queda transparente/oscuro con
pixeles sueltos de color en el borde), y el interior trae vinetado y grano
en vez de un hueso plano. Nada de esto es diseno, es ruido de generacion.

El circulo se asume inscrito en el lienzo cuadrado -es lo que pide el
prompt- asi que el radio real es la mitad del ancho, sin necesidad de
detectarlo por contraste (que fallaba cuando el propio exterior estaba
sucio).

    python scripts/lib/limpiar-circular.py [archivos...]

Sin argumentos procesa todo public/etiquetas/warning/*.png.
"""
from PIL import Image, ImageFilter
import glob, os, sys

BONE = (233, 228, 218)
INK = (12, 12, 11)

# Bandas para aplanar a dos tintas exactas conservando el antialias.
LIMPIO, PLENO = 210, 30
# Vecindad: un pixel solo es tinta si hay un nucleo oscuro cerca. Una
# mancha de generacion no lo tiene; el antialias de una letra si.
NUCLEO, VENTANA = 150, 9
MARGEN_BORDE = 3          # px que se recortan del radio para el corte limpio


def limpiar(path):
    im = Image.open(path).convert('RGB')
    w, h = im.size
    cx, cy = w // 2, h // 2
    r2 = (min(w, h) // 2 - MARGEN_BORDE) ** 2

    gris = im.convert('L')
    vecino = gris.filter(ImageFilter.MinFilter(VENTANA))
    gp, vp = gris.load(), vecino.load()

    out = Image.new('RGB', (w, h), (255, 255, 255))
    op = out.load()

    for y in range(h):
        dy2 = (y - cy) ** 2
        for x in range(w):
            if (x - cx) ** 2 + dy2 > r2:
                continue                        # fuera del circulo: blanco
            v = gp[x, y]
            if vp[x, y] >= NUCLEO:               # sin tinta cerca -> soporte
                op[x, y] = BONE
                continue
            if v >= LIMPIO:
                a = 0.0
            elif v <= PLENO:
                a = 1.0
            else:
                a = (LIMPIO - v) / float(LIMPIO - PLENO)
            op[x, y] = tuple(int(BONE[i] * (1 - a) + INK[i] * a) for i in range(3))

    out.save(path, 'PNG', optimize=True)


objetivos = sys.argv[1:] or sorted(glob.glob('public/etiquetas/warning/*.png'))
for f in objetivos:
    limpiar(f)
    print('%-60s limpio' % f)
