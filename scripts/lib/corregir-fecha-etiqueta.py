#!/usr/bin/env python3
"""Corrige la fecha de la etiqueta en las fotos del Pumpkin King.

    python scripts/lib/corregir-fecha-etiqueta.py

Las velas se fotografiaron con una tirada vieja de etiquetas que decia
`HALLOWEEN 2024 - 01/01`. La etiqueta buena del repo
(`public/etiquetas/final/pumpkin-king.png`) dice `HALLOWEEN 2026 - 01/04`,
asi que el error esta solo en el papel impreso, no en el generador: no hay
nada que arreglar en codigo, hay que retocar las fotos.

Entre las dos cadenas cambian exactamente dos digitos, asi que se sustituyen
esos dos y ni un pixel mas:

  - el `1` final de `01/01` se reemplaza por el `4` de `2024` recortado de la
    MISMA foto. Misma tipografia, misma luz, mismo desenfoque y los mismos
    artefactos de compresion que sus vecinos, que es lo que hace que no se
    note el parche.
  - el `4` de `2024` se reemplaza por un `6`, que no aparece en ninguna parte
    de la foto. Ese si es sintetico: sale de la etiqueta real del repo,
    reducido a la caja del digito que sustituye y ajustado a la densidad de
    tinta de un `0` vecino.

El papel de debajo se reconstruye con una mediana de radio mayor que los
glifos: borra el texto y conserva el degradado, el grano y la sombra del
vidrio, que es justo lo que un relleno plano delataria.

A 5-7 px de alto por digito no hay margen para medir a ojo, asi que las
cajas de cada foto estan medidas sobre la extension real de la tinta y
quedan escritas en FOTOS. Si se re-fotografia una vela, esto sobra: lo
correcto es reimprimir la etiqueta y volver a disparar.

`pumpkin-side` y `pumpkin-up` no estan aqui a proposito: en la primera la
etiqueta esta de canto y en la segunda el renglon cae en el borde inferior,
deformado por la curva. En ninguna de las dos se lee la fecha.

Se corre UNA sola vez, sobre las fotos tal como salieron de camara. Volver a
correrlo sobre las ya corregidas las estropea: clonaria el '6' creyendo que
sigue siendo el '4'. Las fotos buenas estan en git; para rehacerlo hay que
volver atras primero.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from PIL.JpegImagePlugin import get_sampling

RAIZ = Path(__file__).resolve().parents[2]
ETIQUETA = RAIZ / "public/etiquetas/final/pumpkin-king.png"
SEIS = (1600, 1508, 1620, 1538)  # el '6' de "2026" dentro de la etiqueta

# Cajas medidas sobre la tinta de cada foto. Ver el docstring.
#   origen4 : parche con el '4' de 2024, es el molde que se clona
#   cero    : un '0' vecino, referencia de densidad para el '6'
#   uno     : la tinta del '1' final de 01/01
#   borra1  : lo que hay que limpiar para que no quede rastro del '1'
#   borra4  : idem para el '4'
#   pos6    : (x, y, ancho, alto) del '6' nuevo
#   pos4    : esquina donde se pega el parche clonado
#   gamma   : <1 endurece el '6'; sirve para que aguante la compresion
#   jpeg    : con que parametros reescribir. Sin esto se reusan las tablas
#             de cuantizacion del original, que es lo mas barato.
FOTOS = {
    # El renglon del hero mide 5 px de alto y las tablas del JPEG original
    # se comen el '6': queda un '0' y se lee "2020". Reescribirlo con croma
    # sin submuestrear y calidad 92 es lo minimo que lo conserva -sube de 56
    # a ~88 kB, que no le cuesta nada al visitante porque Next sirve un WebP
    # derivado, no este archivo-. El glifo ademas va endurecido.
    "public/colecciones/halloween-2026.jpg": dict(
        origen4=(950, 622, 957, 629),
        cero=(933, 621, 941, 629),
        uno=(1013, 617, 1018, 624),
        borra1=(1011, 615, 1020, 626),
        borra4=(949, 620, 959, 630),
        pos6=(951, 622, 5, 6),
        pos4=(1012, 617),
        mediana=11,
        gamma=0.7,
        densidad=1.25,
        jpeg=dict(quality=92, subsampling=0),
    ),
    "public/objetos/pumpkin-king-master.png": dict(
        origen4=(526, 782, 532, 789),
        cero=(512, 783, 519, 790),
        uno=(577, 775, 581, 782),
        borra1=(575, 773, 583, 784),
        borra4=(525, 781, 533, 790),
        pos6=(527, 783, 4, 6),
        pos4=(577, 775),
        mediana=9,
    ),
}

# El JPG del producto se deriva del master, no se retoca por separado: asi
# no acumula una segunda generacion de compresion.
DERIVADOS = {
    "public/objetos/pumpkin-king-master.png": "public/objetos/pumpkin-king.jpg",
}


def papel(img, r):
    """El fondo de la etiqueta sin texto: mediana de radio mayor que un glifo."""
    return np.asarray(img.filter(ImageFilter.MedianFilter(r)), float)


def cobertura(rgb, pap, caja):
    """Cuanta tinta hay en cada pixel de `caja`, de 0 a 1, contra su papel."""
    x0, y0, x1, y1 = caja
    luz = rgb[y0:y1, x0:x1].mean(2)
    fondo = pap[y0:y1, x0:x1].mean(2)
    return np.clip((fondo - luz) / max(fondo.max() - luz.min(), 1e-6), 0, 1)


def color_tinta(rgb, caja, a, q=0.85):
    """El color de la tinta: media de los pixeles mas cubiertos de `caja`."""
    x0, y0, x1, y1 = caja
    m = a >= np.quantile(a, q)
    return rgb[y0:y1, x0:x1][m if m.any() else a > 0].mean(0)


def borra(rgb, pap, caja):
    x0, y0, x1, y1 = caja
    rgb[y0:y1, x0:x1] = pap[y0:y1, x0:x1]


def pega(rgb, pap, x, y, a, tinta):
    """Pinta un glifo de cobertura `a` sobre el papel que ya hay debajo."""
    h, w = a.shape
    fondo = pap[y:y + h, x:x + w]
    rgb[y:y + h, x:x + w] = fondo * (1 - a[..., None]) + tinta * a[..., None]


def molde_seis():
    """El '6' de la etiqueta real, como cobertura de 0 a 1."""
    raw = Image.open(ETIQUETA)
    plano = Image.new("RGB", raw.size, "white")
    plano.paste(raw, mask=raw.split()[-1])
    return 1.0 - np.asarray(plano.convert("L").crop(SEIS), float) / 255.0


def corrige(ruta, cfg):
    src = RAIZ / ruta
    img = Image.open(src)
    # Hay que leerlas del archivo abierto: una copia ya no las lleva.
    jpeg = (getattr(img, "quantization", None),
            get_sampling(img) if img.format == "JPEG" else None)
    rgb = np.asarray(img.convert("RGB"), float).copy()
    pap = papel(img.convert("RGB"), cfg["mediana"])

    a4 = cobertura(rgb, pap, cfg["origen4"])
    a0 = cobertura(rgb, pap, cfg["cero"])
    a1 = cobertura(rgb, pap, cfg["uno"])
    tinta4 = color_tinta(rgb, cfg["origen4"], a4)
    tinta1 = color_tinta(rgb, cfg["uno"], a1)

    # 01/01 -> 01/04, clonando el '4' que ya existe en la propia foto
    borra(rgb, pap, cfg["borra1"])
    pega(rgb, pap, *cfg["pos4"], a4, tinta1)

    # 2024 -> 2026, con el '6' de la etiqueta a la densidad del '0' vecino
    borra(rgb, pap, cfg["borra4"])
    x, y, w, h = cfg["pos6"]
    seis = Image.fromarray((molde_seis() * 255).astype(np.uint8))
    a6 = np.asarray(seis.resize((w, h), Image.BOX), float) / 255.0
    a6 = (a6 / a6.max()) ** cfg.get("gamma", 1.0)
    pega(rgb, pap, x, y, a6 * min(a0.max() * cfg.get("densidad", 1.0), 1.0), tinta4)

    out = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    if src.suffix.lower() in (".jpg", ".jpeg"):
        opciones = cfg.get("jpeg") or dict(qtables=jpeg[0], subsampling=jpeg[1])
        out.save(src, "JPEG", optimize=True, progressive=True, **opciones)
    else:
        out.save(src)
    print(f"  {ruta}: '4'->'6' en {cfg['pos6'][:2]}, '1'->'4' en {cfg['pos4']}")

    derivado = DERIVADOS.get(ruta)
    if derivado:
        out.convert("RGB").save(RAIZ / derivado, "JPEG", quality=90,
                                optimize=True, progressive=True)
        print(f"  {derivado}: regenerado desde el master")


def main():
    print("HALLOWEEN 2024 - 01/01  ->  HALLOWEEN 2026 - 01/04")
    for ruta, cfg in FOTOS.items():
        if not (RAIZ / ruta).exists():
            sys.exit(f"no existe: {ruta}")
        corrige(ruta, cfg)


if __name__ == "__main__":
    main()
