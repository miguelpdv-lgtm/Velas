# -*- coding: utf-8 -*-
"""Encuentra los huecos de hueso encerrados dentro de la silueta.

Se inunda el hueso desde el borde de la imagen: todo lo que quede sin
alcanzar es un hueco interior de la figura. Las manos son uno de esos
huecos, y se listan con su tamano y posicion para poder elegir cual rellenar
en vez de borrar a ciegas.
"""
from PIL import Image
import sys
from collections import deque

RUTA = 'public/etiquetas/bn/pumpkin-king.png'
ZONA = (930, 240, 1120, 700)      # recuadro del emblema
UMBRAL = 150                       # por encima es hueso

im = Image.open(RUTA).convert('RGB')
g = im.convert('L')
w, h = im.size
x0, y0, x1, y1 = ZONA

hueso = [[g.getpixel((x, y)) >= UMBRAL for x in range(x0, x1)] for y in range(y0, y1)]
W, H = x1 - x0, y1 - y0

# inunda el hueso desde el borde del recuadro
fuera = [[False] * W for _ in range(H)]
q = deque()
for x in range(W):
    for y in (0, H - 1):
        if hueso[y][x]:
            fuera[y][x] = True; q.append((x, y))
for y in range(H):
    for x in (0, W - 1):
        if hueso[y][x] and not fuera[y][x]:
            fuera[y][x] = True; q.append((x, y))
while q:
    x, y = q.popleft()
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < W and 0 <= ny < H and hueso[ny][nx] and not fuera[ny][nx]:
            fuera[ny][nx] = True; q.append((nx, ny))

# lo que queda de hueso sin alcanzar son huecos
visto = [[False] * W for _ in range(H)]
huecos = []
for sy in range(H):
    for sx in range(W):
        if not hueso[sy][sx] or fuera[sy][sx] or visto[sy][sx]:
            continue
        comp, q = [], deque([(sx, sy)])
        visto[sy][sx] = True
        while q:
            x, y = q.popleft()
            comp.append((x, y))
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H and hueso[ny][nx] and not fuera[ny][nx] and not visto[ny][nx]:
                    visto[ny][nx] = True; q.append((nx, ny))
        xs = [p[0] for p in comp]; ys = [p[1] for p in comp]
        huecos.append((len(comp), min(xs) + x0, max(xs) + x0, min(ys) + y0, max(ys) + y0, comp))

huecos.sort(key=lambda c: -c[0])
print('%-4s %-9s %-18s %s' % ('#', 'area', 'x', 'y'))
for i, (a, hx0, hx1, hy0, hy1, _) in enumerate(huecos[:12]):
    print('%-4d %-9d %-18s %s' % (i, a, '%d..%d' % (hx0, hx1), '%d..%d' % (hy0, hy1)))

# rellenar los indicados por linea de comandos
if len(sys.argv) > 1:
    idx = [int(a) for a in sys.argv[1:]]
    px = im.load()
    n = 0
    for i in idx:
        for cx, cy in huecos[i][5]:
            px[cx + x0, cy + y0] = (12, 12, 11)
            n += 1
    im.save(RUTA, 'PNG', optimize=True)
    print()
    print('rellenados %d huecos, %d pixeles' % (len(idx), n))
