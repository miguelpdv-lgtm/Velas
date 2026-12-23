# -*- coding: utf-8 -*-
"""Genera las etiquetas de impresión de la Colección Signature (10 × 4.5 cm) en PDF vectorial de alta resolución.

Calibradas con fondos más vivos y mayor cobertura de tinta para evitar que
los pasteles se laven o se vean blancos al imprimir en vinilo/propalcote adhesivo,
tomando el azul de First Tide como referencia de saturación.

Genera en `public/etiquetas/signature/`:
  1. `luminni-signature-etiquetas-10x4.5cm-imprenta.pdf`
     4 páginas vectoriales (1 por aroma), tamaño final 100×45 mm + 3 mm de sangrado (106×51 mm) con marcas de corte.
  2. `luminni-signature-etiquetas-10x4.5cm-corte-exacto.pdf`
     4 páginas vectoriales (1 por aroma), tamaño exacto 100×45 mm sin marcas (troquel / plotter / montaje propio).
  3. `luminni-signature-plancha-carta-10x4.5cm.pdf`
     5 páginas Carta (215.9×279.4 mm): 10 etiquetas/hoja por aroma (págs. 1-4) + hoja de prueba surtida (pág. 5).
  4. `png/*.png`
     Versiones raster a 600 DPI reales (2504×1205 px, 106×51 mm con sangrado de 3 mm) para imprentas que pidan PNG.

Uso:
    python3 scripts/lib/generar-etiquetas-signature.py
"""
from __future__ import annotations

import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SIG = ROOT / "public" / "signature"
OUT = ROOT / "public" / "etiquetas" / "signature"
PNG_OUT = OUT / "png"
OUT.mkdir(parents=True, exist_ok=True)
PNG_OUT.mkdir(parents=True, exist_ok=True)


def b64_uri(path: Path, mime: str) -> str:
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode('ascii')}"


def load_svg(name: str, old_fill: str | None = None, new_fill: str | None = None) -> str:
    txt = (SIG / name).read_text(encoding="utf-8")
    if old_fill and new_fill:
        txt = txt.replace(old_fill, new_fill).replace(old_fill.upper(), new_fill)
    return txt


F_BODONI_TTF = b64_uri(ROOT / "scripts" / "lib" / "fonts" / "BodoniModa.ttf", "font/ttf")
F_DM = b64_uri(SIG / "fonts" / "dm.woff2", "font/woff2")
F_DM700 = b64_uri(SIG / "fonts" / "dm700.woff2", "font/woff2")
SVG_LOGO = load_svg("luminni.svg")

# Colores calibrados para impresión adhesiva (más cobertura de tinta que en pantalla
# para que no se laven hacia blanco, equiparando la presencia visual del azul de First Tide).
LABELS = [
    {
        "slug": "first-tide",
        "title_lines": ["First", "Tide"],
        "notes": "Sal marina · Eucalipto",
        "bg": "#AED2EA",          # Azul cielo vivo y limpio (referencia probada en impresión)
        "accent": "#103299",      # Azul cobalto intenso
        "old_fill": "#15368f",
        "single_line": False,
        "title_size_mm": 9.4,
        "emblem_size_mm": 33.0,
        "emblem_offset_y_mm": 0.2,
    },
    {
        "slug": "amber-fall",
        "title_lines": ["Amber", "Fall"],
        "notes": "Calabaza · Canela · Vainilla",
        "bg": "#F5B889",          # Durazno-ámbar vivo y cálido (antes se lavaba a casi blanco)
        "accent": "#BF3A0A",      # Terracota quemado profundo
        "old_fill": "#b84214",
        "single_line": False,
        "title_size_mm": 9.4,
        "emblem_size_mm": 34.5,
        "emblem_offset_y_mm": 0.3,
    },
    {
        "slug": "midnight-garden",
        "title_lines": ["Midnight", "Garden"],
        "notes": "Rosa · Cereza negra · Merlot",
        "bg": "#F0A9B1",          # Rosa empolvado vivo (con pigmento real, nada blanquecino)
        "accent": "#9A0B2B",      # Carmín Merlot intenso
        "old_fill": "#93152f",
        "single_line": False,
        "title_size_mm": 8.4,
        "emblem_size_mm": 34.0,
        "emblem_offset_y_mm": 0.3,
    },
    {
        "slug": "afterglow",
        "title_lines": ["Afterglow"],
        "notes": "Arce · Clavo · Humo",
        "bg": "#E7C59B",          # Arena tostada cálida / miel suave (evita el lavado a blanco)
        "accent": "#5C2A10",      # Caoba tostado profundo
        "old_fill": "#542f1c",
        "single_line": True,
        "title_size_mm": 8.8,
        "emblem_size_mm": 35.5,
        "emblem_offset_y_mm": 0.0,
    },
]

COMMON_CSS = f"""
@font-face {{
  font-family: 'BodoniModa';
  src: url({F_BODONI_TTF}) format('truetype');
  font-weight: 400 900;
  font-style: normal;
}}
@font-face {{
  font-family: 'DM';
  src: url({F_DM}) format('woff2');
  font-weight: 400;
}}
@font-face {{
  font-family: 'DM';
  src: url({F_DM700}) format('woff2');
  font-weight: 700;
}}
* {{
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}}
html, body {{
  margin: 0;
  padding: 0;
  background: white;
}}
.label-bleed {{
  position: relative;
  overflow: hidden;
  background: var(--bg);
}}
.label-trim {{
  position: absolute;
  width: 100mm;
  height: 45mm;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4.8mm 10.5mm 4.6mm 11.2mm;
  color: #121210;
}}
.copy {{
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-start;
  z-index: 2;
  max-width: 48mm;
}}
.wordmark {{
  width: 24.5mm;
  margin-top: 0.4mm;
}}
.wordmark svg {{
  display: block;
  width: 100%;
  height: auto;
}}
.title {{
  font-family: 'BodoniModa', serif;
  font-weight: 500;
  font-variation-settings: "opsz" 12, "wght" 500;
  letter-spacing: -0.025em;
  line-height: 0.94;
  color: #121210;
  margin-top: -0.4mm;
}}
.title.single {{
  letter-spacing: -0.03em;
  margin-top: 0;
}}
.notes {{
  font-family: 'BodoniModa', serif;
  font-weight: 500;
  font-variation-settings: "opsz" 11, "wght" 500;
  font-size: 3.0mm;
  line-height: 1.15;
  letter-spacing: 0.005em;
  color: #121210;
  white-space: nowrap;
  margin-bottom: 0.2mm;
}}
.emblem {{
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  z-index: 1;
}}
.emblem svg {{
  display: block;
  width: 100%;
  height: 100%;
}}
"""


def render_label_inner(item: dict, bleed_mm: float = 0.0) -> str:
    emblem_svg = load_svg(f"{item['slug']}.svg", item["old_fill"], item["accent"])
    title_html = "<br>".join(item["title_lines"])
    single_cls = " single" if item["single_line"] else ""
    total_w = 100.0 + 2 * bleed_mm
    total_h = 45.0 + 2 * bleed_mm
    return f"""
    <div class="label-bleed" style="--bg:{item['bg']}; width:{total_w}mm; height:{total_h}mm;">
      <div class="label-trim" style="left:{bleed_mm}mm; top:{bleed_mm}mm;">
        <div class="copy">
          <div class="wordmark">{SVG_LOGO}</div>
          <div class="title{single_cls}" style="font-size:{item['title_size_mm']}mm;">{title_html}</div>
          <div class="notes">{item['notes']}</div>
        </div>
        <div class="emblem" style="width:{item['emblem_size_mm']}mm; height:{item['emblem_size_mm']}mm; transform:translateY({item['emblem_offset_y_mm']}mm);">
          {emblem_svg}
        </div>
      </div>
    </div>
    """


def crop_marks_svg(trim_w: float, trim_h: float, bleed: float) -> str:
    """Marcas de corte finas (0.18 mm) exactamente en las esquinas de 100×45 mm, fuera del área de corte."""
    W = trim_w + 2 * bleed
    H = trim_h + 2 * bleed
    g = 0.8
    lines = [
        (bleed, 0, bleed, bleed - g),
        (0, bleed, bleed - g, bleed),
        (W - bleed, 0, W - bleed, bleed - g),
        (W - bleed + g, bleed, W, bleed),
        (bleed, H - bleed + g, bleed, H),
        (0, H - bleed, bleed - g, H - bleed),
        (W - bleed, H - bleed + g, W - bleed, H),
        (W - bleed + g, H - bleed, W, H - bleed),
    ]
    segs = "".join(
        f'<line x1="{x1:.2f}" y1="{y1:.2f}" x2="{x2:.2f}" y2="{y2:.2f}" stroke="#121210" stroke-width="0.18"/>'
        for x1, y1, x2, y2 in lines
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.2f} {H:.2f}" '
        f'style="position:absolute;inset:0;width:{W:.2f}mm;height:{H:.2f}mm;pointer-events:none;z-index:10;">'
        f"{segs}</svg>"
    )


def html_imprenta_4p() -> str:
    pages = ""
    for item in LABELS:
        pages += f"""
        <section class="page">
          {render_label_inner(item, bleed_mm=3.0)}
          {crop_marks_svg(100.0, 45.0, 3.0)}
        </section>
        """
    return f"""<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>
    @page {{ size: 106mm 51mm; margin: 0; }}
    {COMMON_CSS}
    .page {{ position: relative; width: 106mm; height: 51mm; page-break-after: always; overflow: hidden; }}
    .page:last-child {{ page-break-after: auto; }}
    </style></head><body>{pages}</body></html>"""


def html_corte_exacto_4p() -> str:
    pages = ""
    for item in LABELS:
        pages += f"""
        <section class="page">
          {render_label_inner(item, bleed_mm=0.0)}
        </section>
        """
    return f"""<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>
    @page {{ size: 100mm 45mm; margin: 0; }}
    {COMMON_CSS}
    .page {{ position: relative; width: 100mm; height: 45mm; page-break-after: always; overflow: hidden; }}
    .page:last-child {{ page-break-after: auto; }}
    </style></head><body>{pages}</body></html>"""


def html_plancha_carta() -> str:
    """Hoja Carta (215.9 × 279.4 mm): 2×5 = 10 etiquetas exactas de 100×45 mm por página + marcas finas de corte."""
    pages_spec = [
        ("First Tide · 10 etiquetas (10 × 4.5 cm)", [LABELS[0]] * 10),
        ("Amber Fall · 10 etiquetas (10 × 4.5 cm)", [LABELS[1]] * 10),
        ("Midnight Garden · 10 etiquetas (10 × 4.5 cm)", [LABELS[2]] * 10),
        ("Afterglow · 10 etiquetas (10 × 4.5 cm)", [LABELS[3]] * 10),
        (
            "Prueba de color surtida · 8 etiquetas (2 por aroma · 10 × 4.5 cm)",
            [LABELS[0], LABELS[0], LABELS[1], LABELS[1], LABELS[2], LABELS[2], LABELS[3], LABELS[3]],
        ),
    ]
    pages_html = ""
    for footer_text, items in pages_spec:
        cells = ""
        for it in items:
            # 1.5 mm sangrado interno por etiqueta en la plancha (103×48 mm celda, corte exacto 100×45 mm)
            cells += f"""
            <div class="cell">
              {render_label_inner(it, bleed_mm=1.5)}
              {crop_marks_svg(100.0, 45.0, 1.5)}
            </div>
            """
        swatches = ""
        if len(items) == 8:
            sw = "".join(
                f'<span class="sw"><i style="background:{c["bg"]};"></i>'
                f'<i style="background:{c["accent"]};"></i> '
                f'{" ".join(c["title_lines"])}: {c["bg"]} / {c["accent"]}</span>'
                for c in LABELS
            )
            swatches = f'<div class="swatches">{sw}</div>'
        pages_html += f"""
        <section class="sheet">
          <div class="grid">{cells}</div>
          {swatches}
          <div class="foot">
            <span>LUMINNI · Colección Signature · Corte exacto 100 × 45 mm (10 × 4.5 cm) · Sangrado 1.5 mm</span>
            <span>{footer_text}</span>
          </div>
        </section>
        """
    return f"""<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>
    @page {{ size: 215.9mm 279.4mm; margin: 0; }}
    {COMMON_CSS}
    .sheet {{
      width: 215.9mm;
      height: 279.4mm;
      padding: 10mm 4.45mm 8mm;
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
      grid-template-columns: repeat(2, 103mm);
      gap: 1.8mm 1mm;
      justify-content: center;
    }}
    .cell {{
      position: relative;
      width: 103mm;
      height: 48mm;
      overflow: hidden;
    }}
    .swatches {{
      display: flex;
      flex-wrap: wrap;
      gap: 4mm 6mm;
      justify-content: center;
      font: 400 2.6mm/1.3 DM, sans-serif;
      color: #444;
      margin-top: 4mm;
    }}
    .sw {{ display: inline-flex; align-items: center; gap: 1.2mm; }}
    .sw i {{ display: inline-block; width: 3.2mm; height: 3.2mm; border-radius: 50%; border: 0.2mm solid rgba(0,0,0,0.18); }}
    .foot {{
      width: 204mm;
      display: flex;
      justify-content: space-between;
      font: 400 2.4mm/1 DM, sans-serif;
      color: #6b6862;
      border-top: 0.2mm solid #d8d4cc;
      padding-top: 2.2mm;
    }}
    </style></head><body>{pages_html}</body></html>"""


def main() -> None:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # 1) PDF Imprenta (106×51 mm con sangrado 3 mm + marcas de corte)
        page.set_content(html_imprenta_4p(), wait_until="load")
        page.evaluate("() => document.fonts.ready")
        pdf_imp = OUT / "luminni-signature-etiquetas-10x4.5cm-imprenta.pdf"
        page.pdf(path=str(pdf_imp), prefer_css_page_size=True, print_background=True)
        print(f"OK {pdf_imp.relative_to(ROOT)} ({pdf_imp.stat().st_size // 1024} KB)")

        # 2) PDF Corte exacto (100×45 mm a ras, sin marcas)
        page.set_content(html_corte_exacto_4p(), wait_until="load")
        page.evaluate("() => document.fonts.ready")
        pdf_exact = OUT / "luminni-signature-etiquetas-10x4.5cm-corte-exacto.pdf"
        page.pdf(path=str(pdf_exact), prefer_css_page_size=True, print_background=True)
        print(f"OK {pdf_exact.relative_to(ROOT)} ({pdf_exact.stat().st_size // 1024} KB)")

        # 3) PDF Plancha Carta (215.9×279.4 mm, 10 etiquetas/pág + pág 5 surtida)
        page.set_content(html_plancha_carta(), wait_until="load")
        page.evaluate("() => document.fonts.ready")
        pdf_carta = OUT / "luminni-signature-plancha-carta-10x4.5cm.pdf"
        page.pdf(path=str(pdf_carta), prefer_css_page_size=True, print_background=True)
        print(f"OK {pdf_carta.relative_to(ROOT)} ({pdf_carta.stat().st_size // 1024} KB)")

        # 4) PNGs individuales a 600 DPI exactos (106mm×51mm @ 600dpi = 2504×1205 px)
        # Viewport at 96 CSS dpi: 106mm = 400.63 px, 51mm = 192.76 px -> device_scale_factor = 6.25 => 2504×1205 px (600 DPI!)
        png_page = browser.new_page(viewport={"width": 401, "height": 193}, device_scale_factor=6.25)
        for item in LABELS:
            single_html = f"""<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>
            {COMMON_CSS}
            body {{ width: 106mm; height: 51mm; overflow: hidden; }}
            </style></head><body>{render_label_inner(item, bleed_mm=3.0)}</body></html>"""
            png_page.set_content(single_html, wait_until="load")
            png_page.evaluate("() => document.fonts.ready")
            out_png = PNG_OUT / f"{item['slug']}-10x4.5cm-600dpi.png"
            png_page.screenshot(path=str(out_png), full_page=False)
            print(f"OK {out_png.relative_to(ROOT)} ({out_png.stat().st_size // 1024} KB)")

        # 5) Preview screenshot of Carta page 5 (muestra surtida) for visual check
        prev_page = browser.new_page(viewport={"width": 816, "height": 1056}, device_scale_factor=1.5)
        prev_html = html_plancha_carta()
        # Extract only page 5 (surtida) for preview
        prev_page.set_content(prev_html, wait_until="load")
        prev_page.evaluate("() => document.fonts.ready")
        # Scroll to 5th .sheet element and screenshot it cleanly
        sheets = prev_page.locator(".sheet")
        art_dir = Path("/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b7b06d48-783c-4e7d-a173-3526676f8267/etiquetas_v1")
        art_dir.mkdir(parents=True, exist_ok=True)
        sheets.nth(4).screenshot(path=str(art_dir / "plancha_surtida_preview.png"))
        print("OK saved plancha_surtida_preview.png")

        browser.close()


if __name__ == "__main__":
    main()
