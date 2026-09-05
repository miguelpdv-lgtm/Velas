# -*- coding: utf-8 -*-
"""Rasteriza los SVG finales de Stickers/ a PNG de alta resolucion.

Windows no trae libcairo, asi que el camino directo (cairosvg) no
funciona aqui. En su lugar: svglib convierte el SVG a un dibujo vectorial
de reportlab, reportlab lo escribe a PDF (puro Python, sin libs nativas),
y PyMuPDF rasteriza esa pagina a la resolucion que haga falta conservando
el alpha real -las etiquetas no traen fondo, son solo tinta negra sobre
lienzo transparente-.

    python scripts/lib/svg-a-png.py [ancho_px]

Escribe a public/etiquetas/final/<slug>.png, con fondo transparente y
tambien una copia con fondo hueso (#E9E4DA) lista para imprenta.


Requiere: pip install svglib reportlab pymupdf pillow
(cairosvg no sirve en Windows sin libcairo nativo; de ahi el rodeo por PDF)."""
from svglib.svglib import svg2rlg
from reportlab.graphics import renderPDF
import fitz  # PyMuPDF
from PIL import Image
import io, os, sys

BONE = (233, 228, 218, 255)

MAPA = {
    "Pumpkin_King": "pumpkin-king",
    "Lost_Bride": "the-lost-bride",
    "Lonely_Creature": "the-lonely-creature",
    "Strange_Man": "strange-man",
}

ANCHO_PX = int(sys.argv[1]) if len(sys.argv) > 1 else 3000


def render(nombre_svg, slug):
    drawing = svg2rlg(f"Stickers/{nombre_svg}.svg")
    pdf_bytes = io.BytesIO()
    renderPDF.drawToFile(drawing, pdf_bytes)
    pdf_bytes.seek(0)

    doc = fitz.open(stream=pdf_bytes.read(), filetype="pdf")
    page = doc[0]
    zoom = ANCHO_PX / page.rect.width
    mat = fitz.Matrix(zoom, zoom)
    pix = page.get_pixmap(matrix=mat, alpha=True)

    img = Image.frombytes("RGBA", (pix.width, pix.height), pix.samples)

    os.makedirs("public/etiquetas/final", exist_ok=True)
    ruta_transparente = f"public/etiquetas/final/{slug}.png"
    img.save(ruta_transparente, "PNG", optimize=True)

    sobre_hueso = Image.new("RGBA", img.size, BONE)
    sobre_hueso.alpha_composite(img)
    ruta_hueso = f"public/etiquetas/final/{slug}-hueso.png"
    sobre_hueso.convert("RGB").save(ruta_hueso, "PNG", optimize=True)

    return img.size, os.path.getsize(ruta_transparente), os.path.getsize(ruta_hueso)


print("%-24s %-16s %-12s %s" % ("slug", "tamaño", "transparente", "sobre hueso"))
for svg_name, slug in MAPA.items():
    size, t, h = render(svg_name, slug)
    print("%-24s %-16s %-12s %s" % (slug, "%dx%d" % size, "%d KB" % (t // 1024), "%d KB" % (h // 1024)))
