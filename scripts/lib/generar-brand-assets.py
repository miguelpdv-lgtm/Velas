# -*- coding: utf-8 -*-
"""Genera el kit completo de logo, favicon, Open Graph, avatares y destacadas de LUMINNI Signature.

Usa el trazado vectorial exacto de `public/signature/luminni.svg`, los cuatro
emblemas oficiales y las tipografías reales del repositorio.

Uso:
    python3 scripts/lib/generar-brand-assets.py
"""
from __future__ import annotations

import base64
import mimetypes
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SIG = ROOT / "public" / "signature"
BRAND_OUT = ROOT / "public" / "brand"
BRAND_OUT.mkdir(parents=True, exist_ok=True)


def data_uri(path: Path) -> str:
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    if path.suffix == ".woff2":
        mime = "font/woff2"
    elif path.suffix == ".svg":
        mime = "image/svg+xml"
    elif path.suffix == ".webp":
        mime = "image/webp"
    b64 = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{b64}"


def read_svg(name: str, color: str | None = None) -> str:
    txt = (SIG / name).read_text(encoding="utf-8")
    if color:
        txt = txt.replace("#121210", color)
    return txt


# Exact 'L' path from public/signature/luminni.svg (fill + subtle stroke = exact optical weight)
L_PATH = (
    "M.228979 0V.214795H.613989V2.808545H.228979V3.025366H1.410352V2.808545"
    "H1.025342V.249243H2.407324V.755835H2.656567V0Z"
)

def monogram_svg(fg: str = "#F8F5EF", bg: str | None = "#121210", size: int = 512, radius: int = 0, scale: float = 1.0, show_dots: bool = False) -> str:
    """Devuelve SVG cuadrado con el monograma 'L' exacto de LUMINNI centrado ópticamente."""
    # Exact bounding box of L_PATH in local coords: x in [0.229, 2.657] (w=2.428), y in [0, 3.025] (h=3.025)
    # With stroke-width 0.14 => visual bbox x in [0.159, 2.727] (w=2.568), y in [-0.07, 3.095] (h=3.165)
    # Optical center correction: shift slightly left (~0.04 of width) because the heavy vertical stem sits left.
    cx_local = 1.443 - 0.14
    cy_local = 1.5125
    target_h = size * 0.54 * scale
    s = target_h / 3.165
    tx = size / 2 - cx_local * s
    ty = (size / 2 - (size * 0.04 if show_dots else 0)) + cy_local * s

    bg_rect = ""
    if bg:
        bg_rect = f'<rect width="{size}" height="{size}" rx="{radius}" fill="{bg}"/>'

    dots = ""
    if show_dots:
        colors = ["#15368F", "#B84214", "#93152F", "#542F1C"]
        r = size * 0.019
        gap = size * 0.068
        start_x = size / 2 - (gap * 1.5)
        dy = size * 0.805
        dots = "".join(
            f'<circle cx="{start_x + i * gap:.1f}" cy="{dy:.1f}" r="{r:.1f}" fill="{c}"/>'
            for i, c in enumerate(colors)
        )

    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">'
        f"{bg_rect}"
        f'<path transform="matrix({s:.4f},0,0,{-s:.4f},{tx:.2f},{ty:.2f})" '
        f'd="{L_PATH}" fill="{fg}" stroke="{fg}" stroke-width=".14" '
        f'stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="10"/>'
        f"{dots}"
        f"</svg>"
    )


F_BODONI = data_uri(SIG / "fonts" / "bodoni.woff2")
F_CORM = data_uri(SIG / "fonts" / "cormorant.woff2")
F_DM = data_uri(SIG / "fonts" / "dm.woff2")
F_DM700 = data_uri(SIG / "fonts" / "dm700.woff2")
IMG_COL = data_uri(SIG / "coleccion.webp")
SVG_LOGO_INK = read_svg("luminni.svg")
SVG_LOGO_PAPER = read_svg("luminni.svg", "#F8F5EF")
SVG_MARKS = {
    "first-tide": read_svg("first-tide.svg"),
    "amber-fall": read_svg("amber-fall.svg"),
    "midnight-garden": read_svg("midnight-garden.svg"),
    "afterglow": read_svg("afterglow.svg"),
}

BASE_CSS = f"""
@font-face {{ font-family: Bodoni; src: url({F_BODONI}) format('woff2'); font-weight: 400; font-style: normal; }}
@font-face {{ font-family: Cormorant; src: url({F_CORM}) format('woff2'); font-weight: 400; font-style: italic; }}
@font-face {{ font-family: DM; src: url({F_DM}) format('woff2'); font-weight: 400; font-style: normal; }}
@font-face {{ font-family: DM; src: url({F_DM700}) format('woff2'); font-weight: 700; font-style: normal; }}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{ width: 100%; height: 100%; overflow: hidden; -webkit-font-smoothing: antialiased; }}
.logo svg, .mark svg, .mono svg {{ display: block; width: 100%; height: auto; }}
.mark svg {{ height: 100%; }}
"""


def wrap(body: str, bg: str = "#F8F5EF") -> str:
    return f"""<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>{BASE_CSS} body {{ background:{bg}; }}</style></head><body>{body}</body></html>"""


def write_svg_icons() -> None:
    # Scalable favicon SVG (subtle soft rounding looks clean in modern browsers)
    (ROOT / "src" / "app" / "icon.svg").write_text(
        monogram_svg(fg="#F8F5EF", bg="#121210", size=512, radius=96, scale=1.08),
        encoding="utf-8",
    )
    # Clean reusable brand monogram SVGs
    (BRAND_OUT / "monograma-oscuro.svg").write_text(
        monogram_svg(fg="#F8F5EF", bg="#121210", size=512, radius=0, scale=1.0),
        encoding="utf-8",
    )
    (BRAND_OUT / "monograma-claro.svg").write_text(
        monogram_svg(fg="#121210", bg="#F8F5EF", size=512, radius=0, scale=1.0),
        encoding="utf-8",
    )
    print("OK wrote SVG icons and monograms")


def main() -> None:
    write_svg_icons()

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        # 1) Favicons & public/logo-mark.png
        page = browser.new_page(viewport={"width": 512, "height": 512}, device_scale_factor=1)
        page.set_content(wrap(monogram_svg("#F8F5EF", "#121210", 512, 0, 1.06), "#121210"), wait_until="load")
        page.screenshot(path=str(ROOT / "src" / "app" / "icon.png"))
        print("OK src/app/icon.png (512x512)")

        page.set_viewport_size({"width": 180, "height": 180})
        page.set_content(wrap(monogram_svg("#F8F5EF", "#121210", 180, 0, 1.06), "#121210"), wait_until="load")
        page.screenshot(path=str(ROOT / "src" / "app" / "apple-icon.png"))
        print("OK src/app/apple-icon.png (180x180)")

        page.set_viewport_size({"width": 1024, "height": 1024})
        page.set_content(wrap(monogram_svg("#121210", "#F8F5EF", 1024, 0, 1.02, show_dots=True), "#F8F5EF"), wait_until="load")
        page.screenshot(path=str(ROOT / "public" / "logo-mark.png"))
        print("OK public/logo-mark.png (1024x1024)")

        # 2) Social Profile Avatars (1080x1080, optically centered inside circular crop)
        page.set_viewport_size({"width": 1080, "height": 1080})

        # Principal oscuro (RECOMENDADO para IG y TikTok)
        page.set_content(wrap(monogram_svg("#F8F5EF", "#121210", 1080, 0, 0.96, show_dots=False), "#121210"), wait_until="load")
        page.screenshot(path=str(BRAND_OUT / "avatar-ig-tiktok-oscuro.png"))

        # Claro con los 4 puntos de color Signature
        page.set_content(wrap(monogram_svg("#121210", "#F8F5EF", 1080, 0, 0.88, show_dots=True), "#F8F5EF"), wait_until="load")
        page.screenshot(path=str(BRAND_OUT / "avatar-ig-tiktok-claro.png"))

        # Oscuro editorial con los 4 colores de aroma debajo
        page.set_content(wrap(monogram_svg("#F8F5EF", "#121210", 1080, 0, 0.88, show_dots=True), "#121210"), wait_until="load")
        page.screenshot(path=str(BRAND_OUT / "avatar-ig-tiktok-aromas.png"))

        # Wordmark completo sobre fondo tinta (ideal para WhatsApp Business / perfiles grandes)
        wm_html = f"""
        <div style="width:1080px;height:1080px;background:#121210;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;padding:120px;">
          <div class="logo" style="width:760px;">{SVG_LOGO_PAPER}</div>
          <div style="width:88px;height:1px;background:rgba(248,245,239,0.34);"></div>
          <div style="font:italic 400 48px/1 Cormorant,serif;color:#E9DFD0;">La forma del aroma.</div>
          <div style="display:flex;gap:24px;margin-top:12px;">
            <span style="width:16px;height:16px;border-radius:50%;background:#D9E6ED;display:block;"></span>
            <span style="width:16px;height:16px;border-radius:50%;background:#EEDFD0;display:block;"></span>
            <span style="width:16px;height:16px;border-radius:50%;background:#ECD8D3;display:block;"></span>
            <span style="width:16px;height:16px;border-radius:50%;background:#EBE3D7;display:block;"></span>
          </div>
        </div>
        """
        page.set_content(wrap(wm_html, "#121210"), wait_until="load")
        page.evaluate("() => document.fonts.ready")
        page.screenshot(path=str(BRAND_OUT / "avatar-wordmark-oscuro.png"))
        print("OK 4 social avatars (1080x1080)")

        # 3) Horizontal transparent lockups (for video watermarks, Reels, TikTok, email signatures)
        page.set_viewport_size({"width": 1600, "height": 420})
        marks_row = "".join(f'<div class="mark" style="width:72px;height:72px;">{SVG_MARKS[s]}</div>' for s in ["first-tide", "amber-fall", "midnight-garden", "afterglow"])
        lockup_dark = f"""
        <div style="width:1600px;height:420px;display:flex;align-items:center;justify-content:space-between;padding:0 90px;background:transparent;">
          <div style="display:flex;flex-direction:column;gap:18px;">
            <div class="logo" style="width:740px;">{SVG_LOGO_INK}</div>
            <div style="font:700 18px/1 DM,sans-serif;letter-spacing:0.28em;text-transform:uppercase;color:#5b5750;">La forma del aroma · Colección Signature</div>
          </div>
          <div style="display:flex;gap:28px;align-items:center;">{marks_row}</div>
        </div>
        """
        page.set_content(wrap(lockup_dark, "transparent"), wait_until="load")
        page.evaluate("() => document.fonts.ready")
        page.screenshot(path=str(BRAND_OUT / "logo-horizontal-oscuro.png"), omit_background=True)

        lockup_light = f"""
        <div style="width:1600px;height:420px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;background:transparent;">
          <div class="logo" style="width:940px;">{SVG_LOGO_PAPER}</div>
          <div style="font:italic 400 44px/1 Cormorant,serif;color:#F8F5EF;opacity:0.92;">La forma del aroma.</div>
        </div>
        """
        page.set_content(wrap(lockup_light, "transparent"), wait_until="load")
        page.evaluate("() => document.fonts.ready")
        page.screenshot(path=str(BRAND_OUT / "logo-horizontal-claro.png"), omit_background=True)
        print("OK 2 horizontal transparent lockups (1600x420)")

        # 4) Open Graph / Twitter share card (1200x630)
        page.set_viewport_size({"width": 1200, "height": 630})
        og_marks = "".join(f'<div class="mark" style="width:42px;height:42px;">{SVG_MARKS[s]}</div>' for s in ["first-tide", "amber-fall", "midnight-garden", "afterglow"])
        og_html = f"""
        <div style="width:1200px;height:630px;background:#F8F5EF;display:grid;grid-template-columns:1.05fr 0.95fr;overflow:hidden;">
          <div style="padding:64px 62px;display:flex;flex-direction:column;justify-content:space-between;">
            <div style="font:700 13px/1 DM,sans-serif;letter-spacing:0.22em;text-transform:uppercase;color:#7a766f;">Colección Signature · Colombia</div>
            <div style="display:flex;flex-direction:column;gap:22px;">
              <div class="logo" style="width:430px;">{SVG_LOGO_INK}</div>
              <div style="width:68px;height:1px;background:rgba(18,18,16,0.22);"></div>
              <div style="font:italic 400 42px/1.12 Cormorant,serif;color:#1c1b18;">La forma del aroma.</div>
              <div style="font:400 19px/1.5 DM,sans-serif;color:#55524c;max-width:440px;">Cuatro velas aromáticas hechas en Barranquilla. Envíos a toda Colombia · $54.900 COP.</div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <div style="display:flex;gap:18px;">{og_marks}</div>
              <div style="font:700 13px/1 DM,sans-serif;letter-spacing:0.16em;text-transform:uppercase;color:#121210;">@luminni.co</div>
            </div>
          </div>
          <div style="position:relative;overflow:hidden;">
            <img src="{IMG_COL}" style="width:100%;height:100%;object-fit:cover;object-position:center 46%;" />
          </div>
        </div>
        """
        page.set_content(wrap(og_html, "#F8F5EF"), wait_until="load")
        page.evaluate("() => document.fonts.ready")
        page.screenshot(path=str(BRAND_OUT / "og-luminni.png"))
        page.screenshot(path=str(ROOT / "src" / "app" / "opengraph-image.png"))
        page.screenshot(path=str(ROOT / "src" / "app" / "twitter-image.png"))
        print("OK Open Graph / Twitter share cards (1200x630)")

        # 5) 5 Instagram Highlight Covers (1080x1920, crisp icon centered for circular crop)
        page.set_viewport_size({"width": 1080, "height": 1920})
        highlights = [
            ("highlight-aromas.png", "#D9E6ED", "#121210", f'<div class="mark" style="width:300px;height:300px;">{SVG_MARKS["first-tide"]}</div>'),
            ("highlight-signature.png", "#121210", "#F8F5EF", monogram_svg("#F8F5EF", None, 480, 0, 1.05)),
            ("highlight-envios.png", "#EEDFD0", "#121210",
             '<svg viewBox="0 0 120 120" width="290" height="290" fill="none" stroke="#121210" stroke-width="2.6" stroke-linecap="square" stroke-linejoin="miter">'
             '<rect x="18" y="34" width="84" height="60"/><path d="M18 48h84M46 34v14M74 34v14M38 72h20"/></svg>'),
            ("highlight-garantia.png", "#ECD8D3", "#121210",
             '<div style="display:flex;flex-direction:column;align-items:center;gap:14px;">'
             '<div style="font:400 220px/0.86 Bodoni,serif;letter-spacing:-0.05em;color:#93152F;">10</div>'
             '<div style="font:700 32px/1 DM,sans-serif;letter-spacing:0.26em;text-transform:uppercase;color:#121210;">DÍAS</div></div>'),
            ("highlight-pedir.png", "#EBE3D7", "#121210",
             '<svg viewBox="0 0 120 120" width="280" height="280" fill="none" stroke="#121210" stroke-width="2.6" stroke-linecap="square">'
             '<path d="M24 40h72l-6 60H30L24 40z"/><path d="M44 40V30a16 16 0 0 1 32 0v10"/></svg>'),
        ]
        for fname, bg, fg, inner in highlights:
            h_html = f"""
            <div style="width:1080px;height:1920px;background:{bg};display:flex;align-items:center;justify-content:center;">
              <div style="display:flex;align-items:center;justify-content:center;width:620px;height:620px;">
                {inner}
              </div>
            </div>
            """
            page.set_content(wrap(h_html, bg), wait_until="load")
            page.evaluate("() => document.fonts.ready")
            page.screenshot(path=str(BRAND_OUT / fname))
        print("OK 5 Instagram Highlight covers (1080x1920)")

        browser.close()


if __name__ == "__main__":
    main()
