# -*- coding: utf-8 -*-
"""Genera las etiquetas de impresión de la Colección Signature (10 × 5 cm) en PDF vectorial de alta resolución.

Basado en los vectores originales de `EtiquetasV3(10x5cm).pdf` (`etiquetas_vectores_v3.json`),
usando `First Tide` como plantilla maestra de tipografía y tamaños (misma altura de mayúsculas,
mismo grosor de trazo, emblemas pegados al texto y bloque completo centrado con margen
izquierdo = derecho en cada etiqueta), conservando los 4 emblemas y colores originales V3.

Genera en `public/etiquetas/signature/`:
  1. `luminni-signature-etiquetas-10x5cm-imprenta.pdf`
     4 páginas vectoriales (1 por aroma), tamaño final 100×50 mm + 3 mm de sangrado (106×56 mm) con marcas de corte.
  2. `luminni-signature-etiquetas-10x5cm-corte-exacto.pdf`
     4 páginas vectoriales (1 por aroma), tamaño exacto 100×50 mm sin marcas (troquel / plotter / montaje propio).
  3. `luminni-signature-plancha-carta-10x5cm.pdf`
     5 páginas Carta (215.9×279.4 mm): 10 etiquetas/hoja por aroma (págs. 1–4) + hoja de prueba surtida (pág. 5).
  4. `png/{slug}-10x5cm-600dpi.png`
     Versiones raster a 600 DPI reales (2504×1323 px, 106×56 mm con sangrado de 3 mm) para imprentas que pidan PNG.

Uso:
    python3 scripts/lib/generar-etiquetas-signature.py
"""
from __future__ import annotations

import base64
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SIG = ROOT / "public" / "signature"
OUT = ROOT / "public" / "etiquetas" / "signature"
PNG_OUT = OUT / "png"
OUT.mkdir(parents=True, exist_ok=True)
PNG_OUT.mkdir(parents=True, exist_ok=True)

VECS = json.loads((ROOT / "scripts" / "lib" / "etiquetas_vectores_v3.json").read_text(encoding="utf-8"))
PT_W, PT_H = VECS["page_pt"]  # 294.8032 x 153.0709 pt (104 x 54 mm original with 2 mm bleed)
INK = VECS["ink"]
PT2MM = 25.4 / 72.0

F_DM = "data:font/woff2;base64," + base64.b64encode((SIG / "fonts" / "dm.woff2").read_bytes()).decode("ascii")

# Orden oficial y parámetros calibrados sobre la plantilla maestra First Tide:
# - Todas las etiquetas usan exactamente la altura de mayúscula de First Tide (10.07 mm)
# - Mismo trazo exacto de First Tide (0.399 pt en LUMINNI, 0.363 pt en títulos, 0.166 pt en notas)
# - Emblema pegado al título y bloque completo [texto + emblema] centrado horizontalmente (margen izq == der)
ORDER = [
    {"slug": "amber-fall",      "name": "Amber Fall",      "scale": 1.1135, "gap_pt": 11.5},
    {"slug": "first-tide",      "name": "First Tide",      "scale": 1.0000, "gap_pt": 17.2},
    {"slug": "midnight-garden", "name": "Midnight Garden", "scale": 1.1580, "gap_pt":  8.5},
    {"slug": "afterglow",       "name": "Afterglow",       "scale": 1.1600, "gap_pt": 10.5},
]

# Anclas verticales maestras tomadas de First Tide (en pt sobre lienzo 104×54 mm)
FT_WM_Y0 = 21.89
FT_L1_Y0 = 42.45
FT_L2_Y0 = 76.50
FT_TITLE_CY = (42.45 + 105.40) / 2.0
FT_NOTES_Y0 = 121.55
BASE_X = 58.20


def build_label_svg(cfg: dict, clip_suffix: str = "") -> tuple[str, dict]:
    """Devuelve el SVG completo de la etiqueta (viewBox 104×54 mm) y sus métricas de centrado."""
    slug = cfg["slug"]
    sc = cfg["scale"]
    lab = VECS["labels"][slug]
    bg = lab["bg"]
    accent = lab["accent"]

    # 1) LUMINNI
    wm = lab["wordmark"]
    wm_x0, wm_y0, wm_x1, _ = wm["rect"]
    wm_dx = BASE_X - wm_x0
    wm_dy = FT_WM_Y0 - wm_y0
    wm_svg = (
        f'<g transform="translate({wm_dx:.3f} {wm_dy:.3f})">'
        f'<path d="{wm["d"]}" fill="{INK}" stroke="{INK}" stroke-width="0.399" stroke-linejoin="round"/>'
        f"</g>"
    )
    wm_right = BASE_X + (wm_x1 - wm_x0)

    # 2) Título escalado a la altura exacta de First Tide
    sw_title = 0.363 / sc
    if lab["two_line"]:
        t1, t2 = lab["titles"]
        t1_w = (t1["rect"][2] - t1["rect"][0]) * sc
        t2_w = (t2["rect"][2] - t2["rect"][0]) * sc
        title_svg = (
            f'<g transform="translate({BASE_X:.3f} {FT_L1_Y0:.3f}) scale({sc:.5f}) '
            f'translate({-t1["rect"][0]:.3f} {-t1["rect"][1]:.3f})">'
            f'<path d="{t1["d"]}" fill="{INK}" stroke="{INK}" stroke-width="{sw_title:.4f}" stroke-linejoin="round"/>'
            f"</g>\n"
            f'<g transform="translate({BASE_X:.3f} {FT_L2_Y0:.3f}) scale({sc:.5f}) '
            f'translate({-t2["rect"][0]:.3f} {-t2["rect"][1]:.3f})">'
            f'<path d="{t2["d"]}" fill="{INK}" stroke="{INK}" stroke-width="{sw_title:.4f}" stroke-linejoin="round"/>'
            f"</g>"
        )
        title_right = BASE_X + max(t1_w, t2_w)
    else:
        t1 = lab["titles"][0]
        t1_w = (t1["rect"][2] - t1["rect"][0]) * sc
        # Altura real de mayúscula en Afterglow original (sin descendente de 'g') = 24.18 pt
        cap_h = 24.18 * sc
        y0_target = FT_TITLE_CY - cap_h / 2.0
        title_svg = (
            f'<g transform="translate({BASE_X:.3f} {y0_target:.3f}) scale({sc:.5f}) '
            f'translate({-t1["rect"][0]:.3f} {-t1["rect"][1]:.3f})">'
            f'<path d="{t1["d"]}" fill="{INK}" stroke="{INK}" stroke-width="{sw_title:.4f}" stroke-linejoin="round"/>'
            f"</g>"
        )
        title_right = BASE_X + t1_w

    # 3) Notas (mismo tamaño y trazo en todas)
    no = lab["notes"]
    n_x0, n_y0, n_x1, _ = no["rect"]
    notes_svg = (
        f'<g transform="translate({BASE_X - n_x0:.3f} {FT_NOTES_Y0 - n_y0:.3f})">'
        f'<path d="{no["d"]}" fill="{INK}" stroke="{INK}" stroke-width="0.166" stroke-linejoin="round"/>'
        f"</g>"
    )
    notes_right = BASE_X + (n_x1 - n_x0)

    # 4) Emblema original V3 pegado al título (usando bbox visual real)
    ex0_orig, ex1_orig = lab["emblem_visual_x"]
    emb_x0_target = title_right + cfg["gap_pt"]
    edx = emb_x0_target - ex0_orig
    emb_paths = "\n".join(f'<path d="{d}" fill="{accent}"/>' for d in lab["emblem_paths"])
    if slug == "first-tide":
        cid = f"ft-clip-{clip_suffix or 'main'}"
        emb_svg = (
            f'<defs><clipPath id="{cid}"><circle cx="190.44" cy="75.48" r="46.20"/></clipPath></defs>'
            f'<g transform="translate({edx:.3f} 0)"><g clip-path="url(#{cid})">{emb_paths}</g></g>'
        )
    else:
        emb_svg = f'<g transform="translate({edx:.3f} 0)">{emb_paths}</g>'
    emb_right = emb_x0_target + (ex1_orig - ex0_orig)

    # 5) Centrado horizontal exacto del bloque completo [texto + emblema]
    lockup_x0 = BASE_X
    lockup_x1 = max(wm_right, title_right, notes_right, emb_right)
    lockup_w = lockup_x1 - lockup_x0
    shift_x = (PT_W - lockup_w) / 2.0 - lockup_x0

    margin_trim_mm = (lockup_x0 + shift_x) * PT2MM - 2.0
    svg = (
        f'<svg class="art-svg" viewBox="0 0 {PT_W:.4f} {PT_H:.4f}" xmlns="http://www.w3.org/2000/svg">'
        f'<rect x="0" y="0" width="{PT_W:.4f}" height="{PT_H:.4f}" fill="{bg}"/>'
        f'<g transform="translate({shift_x:.3f} 0)">'
        f"{emb_svg}\n{wm_svg}\n{title_svg}\n{notes_svg}"
        f"</g></svg>"
    )
    metrics = {
        "slug": slug,
        "bg": bg,
        "accent": accent,
        "margin_mm": round(margin_trim_mm, 2),
        "lockup_w_mm": round(lockup_w * PT2MM, 2),
    }
    return svg, metrics


def render_label_box(cfg: dict, bleed_mm: float, crop_marks: bool = False, uid: str = "") -> str:
    """Renderiza una etiqueta de 100×50 mm + sangrado configurable (0, 1.0 o 3.0 mm)."""
    lab = VECS["labels"][cfg["slug"]]
    svg, _ = build_label_svg(cfg, clip_suffix=f"{cfg['slug']}-{uid}")
    box_w = 100.0 + 2.0 * bleed_mm
    box_h = 50.0 + 2.0 * bleed_mm
    # El SVG nativo mide 104×54 mm (ya tiene 2 mm de sangrado). Para centrarlo en box_w×box_h:
    off_x = bleed_mm - 2.0
    off_y = bleed_mm - 2.0
    marks = ""
    if crop_marks and bleed_mm >= 1.0:
        b = bleed_mm
        marks = f"""
        <div class="cm cm-tl-h" style="left:0;top:{b}mm;width:{b - 0.6:.2f}mm;"></div>
        <div class="cm cm-tl-v" style="left:{b}mm;top:0;height:{b - 0.6:.2f}mm;"></div>
        <div class="cm cm-tr-h" style="right:0;top:{b}mm;width:{b - 0.6:.2f}mm;"></div>
        <div class="cm cm-tr-v" style="right:{b}mm;top:0;height:{b - 0.6:.2f}mm;"></div>
        <div class="cm cm-bl-h" style="left:0;bottom:{b}mm;width:{b - 0.6:.2f}mm;"></div>
        <div class="cm cm-bl-v" style="left:{b}mm;bottom:0;height:{b - 0.6:.2f}mm;"></div>
        <div class="cm cm-br-h" style="right:0;bottom:{b}mm;width:{b - 0.6:.2f}mm;"></div>
        <div class="cm cm-br-v" style="right:{b}mm;bottom:0;height:{b - 0.6:.2f}mm;"></div>
        """
    return (
        f'<div class="lbl-box" style="width:{box_w:.2f}mm;height:{box_h:.2f}mm;background:{lab["bg"]};">'
        f'<div class="art-wrap" style="left:{off_x:.2f}mm;top:{off_y:.2f}mm;width:104mm;height:54mm;">{svg}</div>'
        f"{marks}"
        f"</div>"
    )


COMMON_CSS = f"""
@font-face {{
  font-family: "DM";
  src: url("{F_DM}") format("woff2");
  font-weight: 400;
}}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{
  margin: 0; padding: 0;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}}
.lbl-box {{
  position: relative;
  overflow: hidden;
}}
.art-wrap {{
  position: absolute;
}}
.art-svg {{
  display: block;
  width: 104mm;
  height: 54mm;
}}
.cm {{
  position: absolute;
  background: rgba(35, 31, 32, 0.55);
  z-index: 10;
}}
.cm-tl-h, .cm-tr-h, .cm-bl-h, .cm-br-h {{ height: 0.18mm; }}
.cm-tl-v, .cm-tr-v, .cm-bl-v, .cm-br-v {{ width: 0.18mm; }}
"""


def html_imprenta_4p() -> str:
    pages = "".join(
        f'<section class="page">{render_label_box(c, bleed_mm=3.0, crop_marks=True, uid=f"imp-{i}")}</section>'
        for i, c in enumerate(ORDER)
    )
    return f"""<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>
    @page {{ size: 106mm 56mm; margin: 0; }}
    {COMMON_CSS}
    .page {{ width: 106mm; height: 56mm; page-break-after: always; }}
    .page:last-child {{ page-break-after: auto; }}
    </style></head><body>{pages}</body></html>"""


def html_corte_exacto_4p() -> str:
    pages = "".join(
        f'<section class="page">{render_label_box(c, bleed_mm=0.0, crop_marks=False, uid=f"ex-{i}")}</section>'
        for i, c in enumerate(ORDER)
    )
    return f"""<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>
    @page {{ size: 100mm 50mm; margin: 0; }}
    {COMMON_CSS}
    .page {{ width: 100mm; height: 50mm; page-break-after: always; }}
    .page:last-child {{ page-break-after: auto; }}
    </style></head><body>{pages}</body></html>"""


def html_plancha_carta() -> str:
    """5 páginas Carta (215.9×279.4 mm): págs 1–4 con 10 etiquetas/aroma (2×5), pág 5 surtida (8 etiquetas + paleta)."""
    sheets = []
    # Páginas 1–4: 10 etiquetas (2 cols × 5 filas) de 100×50 mm + 1 mm sangrado (celda 102×52 mm)
    for si, cfg in enumerate(ORDER):
        cells = "".join(
            f'<div class="cell">{render_label_box(cfg, bleed_mm=1.0, crop_marks=True, uid=f"s{si}-{k}")}</div>'
            for k in range(10)
        )
        lab = VECS["labels"][cfg["slug"]]
        sheets.append(f"""
        <section class="sheet">
          <div class="grid">{cells}</div>
          <div class="foot">
            <span>LUMINNI · Signature · {cfg['name']} (10 unidades · corte final 100 × 50 mm · sangrado 1 mm)</span>
            <span>Fondo {lab['bg']} · Acento {lab['accent']}</span>
          </div>
        </section>
        """)

    # Página 5: Hoja surtida de prueba (2 de cada aroma = 8 etiquetas) + tabla de colores
    mix_items = [ORDER[0], ORDER[0], ORDER[1], ORDER[1], ORDER[2], ORDER[2], ORDER[3], ORDER[3]]
    mix_cells = "".join(
        f'<div class="cell">{render_label_box(c, bleed_mm=1.0, crop_marks=True, uid=f"mix-{k}")}</div>'
        for k, c in enumerate(mix_items)
    )
    swatches = "".join(
        f'<span class="sw"><i style="background:{VECS["labels"][c["slug"]]["bg"]}"></i>'
        f'<i style="background:{VECS["labels"][c["slug"]]["accent"]}"></i>'
        f'{c["name"]} ({VECS["labels"][c["slug"]]["bg"]} / {VECS["labels"][c["slug"]]["accent"]})</span>'
        for c in ORDER
    )
    sheets.append(f"""
    <section class="sheet">
      <div class="grid">{mix_cells}</div>
      <div class="swatches">{swatches}</div>
      <div class="foot">
        <span>LUMINNI · Signature · Hoja surtida de prueba (8 unidades · corte final 100 × 50 mm · sangrado 1 mm)</span>
        <span>Imprimir al 100 % sin ajustar a página · Carta (215.9 × 279.4 mm)</span>
      </div>
    </section>
    """)

    return f"""<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>
    @page {{ size: 215.9mm 279.4mm; margin: 0; }}
    {COMMON_CSS}
    .sheet {{
      width: 215.9mm;
      height: 279.4mm;
      padding: 5.5mm 4.5mm 4.5mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: center;
      page-break-after: always;
      background: #ffffff;
    }}
    .sheet:last-child {{ page-break-after: auto; }}
    .grid {{
      display: grid;
      grid-template-columns: repeat(2, 102mm);
      gap: 1.0mm 1.5mm;
      justify-content: center;
    }}
    .cell {{
      position: relative;
      width: 102mm;
      height: 52mm;
      overflow: hidden;
    }}
    .swatches {{
      display: flex;
      flex-wrap: wrap;
      gap: 3mm 6mm;
      justify-content: center;
      font: 400 2.6mm/1.3 DM, sans-serif;
      color: #333;
      margin-top: 2mm;
    }}
    .sw {{ display: inline-flex; align-items: center; gap: 1.2mm; }}
    .sw i {{ display: inline-block; width: 3.2mm; height: 3.2mm; border-radius: 50%; border: 0.2mm solid rgba(0,0,0,0.2); }}
    .foot {{
      width: 205.5mm;
      display: flex;
      justify-content: space-between;
      font: 400 2.35mm/1 DM, sans-serif;
      color: #6b6862;
      border-top: 0.2mm solid #d8d4cc;
      padding-top: 2mm;
    }}
    </style></head><body>{"".join(sheets)}</body></html>"""


def main() -> None:
    for c in ORDER:
        _, m = build_label_svg(c)
        print(f"METRICS {m['slug']:16s} bg={m['bg']} accent={m['accent']} margin_izq=der={m['margin_mm']}mm lockup_w={m['lockup_w_mm']}mm")

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # 1) PDF Imprenta (106×56 mm con sangrado 3 mm + marcas de corte)
        page.set_content(html_imprenta_4p(), wait_until="load")
        pdf_imp = OUT / "luminni-signature-etiquetas-10x5cm-imprenta.pdf"
        page.pdf(path=str(pdf_imp), prefer_css_page_size=True, print_background=True)
        print(f"OK {pdf_imp.relative_to(ROOT)} ({pdf_imp.stat().st_size // 1024} KB)")

        # 2) PDF Corte exacto (100×50 mm a ras, sin marcas)
        page.set_content(html_corte_exacto_4p(), wait_until="load")
        pdf_exact = OUT / "luminni-signature-etiquetas-10x5cm-corte-exacto.pdf"
        page.pdf(path=str(pdf_exact), prefer_css_page_size=True, print_background=True)
        print(f"OK {pdf_exact.relative_to(ROOT)} ({pdf_exact.stat().st_size // 1024} KB)")

        # 3) PDF Plancha Carta (215.9×279.4 mm, 10 etiquetas/pág + pág 5 surtida)
        page.set_content(html_plancha_carta(), wait_until="load")
        pdf_carta = OUT / "luminni-signature-plancha-carta-10x5cm.pdf"
        page.pdf(path=str(pdf_carta), prefer_css_page_size=True, print_background=True)
        print(f"OK {pdf_carta.relative_to(ROOT)} ({pdf_carta.stat().st_size // 1024} KB)")

        # 4) PNGs individuales a 600 DPI reales (106×56 mm @ 600dpi = 2504×1323 px)
        # 106mm @ 96 CSS dpi = 400.63 px, 56mm = 211.65 px -> device_scale_factor = 6.25 => 2504×1323 px
        png_page = browser.new_page(viewport={"width": 401, "height": 212}, device_scale_factor=6.25)
        for cfg in ORDER:
            single_html = f"""<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>
            {COMMON_CSS}
            body {{ width: 106mm; height: 56mm; overflow: hidden; }}
            </style></head><body>{render_label_box(cfg, bleed_mm=3.0, crop_marks=False, uid="png")}</body></html>"""
            png_page.set_content(single_html, wait_until="load")
            out_png = PNG_OUT / f"{cfg['slug']}-10x5cm-600dpi.png"
            png_page.screenshot(path=str(out_png), full_page=False)
            print(f"OK {out_png.relative_to(ROOT)} ({out_png.stat().st_size // 1024} KB)")

        browser.close()


if __name__ == "__main__":
    main()
