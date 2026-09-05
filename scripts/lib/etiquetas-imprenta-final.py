# -*- coding: utf-8 -*-
"""Etiquetas de imprenta a partir del vector final de Stickers/.

Sustituye a las versiones generadas con IA: mismo layout exacto (son el
trazado vectorial de esas mismas etiquetas, ya retocado y aprobado a mano),
pero renderizadas directo desde el SVG a la resolucion de imprenta -sin
el escalado con perdida de una imagen ya generada- y con el sangrado real
de 3 mm que exige el troquel.

Medidas fijas por las dimensiones reales del vaso (ver conversacion sobre
el envase de 69,9 mm de diametro): corte 78 x 43.9 mm, sangrado 3 mm,
lienzo final 84 x 49.9 mm a ~1250 ppp.

    python scripts/lib/etiquetas-imprenta-final.py


Requiere: pip install svglib reportlab pymupdf pillow
(cairosvg no sirve en Windows sin libcairo nativo; de ahi el rodeo por PDF)."""
from svglib.svglib import svg2rlg
from reportlab.graphics import renderPDF
import fitz
from PIL import Image
import io, os

BONE = (233, 228, 218, 255)

MAPA = {
    "Pumpkin_King": "pumpkin-king",
    "Lost_Bride": "the-lost-bride",
    "Lonely_Creature": "the-lonely-creature",
    "Strange_Man": "strange-man",
}

TRIM_MM = (78.0, 43.9)
BLEED_MM = 3.0
DPI = 1250


def mm_a_px(mm):
    return int(round(mm / 25.4 * DPI))


def render(nombre_svg, slug):
    drawing = svg2rlg(f"Stickers/{nombre_svg}.svg")
    buf = io.BytesIO()
    renderPDF.drawToFile(drawing, buf)
    buf.seek(0)

    doc = fitz.open(stream=buf.read(), filetype="pdf")
    page = doc[0]

    trim_w, trim_h = mm_a_px(TRIM_MM[0]), mm_a_px(TRIM_MM[1])
    zoom = trim_w / page.rect.width
    pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=True)
    arte = Image.frombytes("RGBA", (pix.width, pix.height), pix.samples)
    if arte.size != (trim_w, trim_h):
        arte = arte.resize((trim_w, trim_h), Image.LANCZOS)

    b = mm_a_px(BLEED_MM)
    lienzo = Image.new("RGBA", (trim_w + 2 * b, trim_h + 2 * b), BONE)
    lienzo.alpha_composite(arte, (b, b))

    os.makedirs("public/etiquetas/imprenta", exist_ok=True)
    out = f"public/etiquetas/imprenta/{slug}.png"
    lienzo.convert("RGB").save(out, "PNG", optimize=True)
    return lienzo.size, os.path.getsize(out)


print("%-24s %-16s %s   (corte %.1f x %.1f mm + %.0f mm sangrado)" % (
    "slug", "px", "peso", *TRIM_MM, BLEED_MM))
for svg_name, slug in MAPA.items():
    size, peso = render(svg_name, slug)
    print("%-24s %-16s %d KB" % (slug, "%dx%d" % size, peso // 1024))
