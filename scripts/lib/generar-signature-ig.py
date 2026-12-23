# -*- coding: utf-8 -*-
"""Genera el kit completo de rebranding y lanzamiento de LUMINNI Signature para Instagram.

Produce 12 posts de feed (1080x1350, 4:5) y 3 Stories (1080x1920, 9:16) usando
las fuentes oficiales, emblemas SVG y fotografías reales del repositorio.

Uso:
    python3 scripts/lib/generar-signature-ig.py
"""
from __future__ import annotations

import base64
import mimetypes
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SIG = ROOT / "public" / "signature"
OUT = ROOT / "public" / "instagram" / "signature"
OUT.mkdir(parents=True, exist_ok=True)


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


# Carga de activos embebidos en base64 para render 100% determinista y offline
F_BODONI = data_uri(SIG / "fonts" / "bodoni.woff2")
F_CORM = data_uri(SIG / "fonts" / "cormorant.woff2")
F_DM = data_uri(SIG / "fonts" / "dm.woff2")
F_DM700 = data_uri(SIG / "fonts" / "dm700.woff2")

IMG_COL = data_uri(SIG / "coleccion.webp")
IMG_TARJ = data_uri(SIG / "tarjetas.webp")
IMGS = {
    "first-tide": data_uri(SIG / "first-tide.webp"),
    "amber-fall": data_uri(SIG / "amber-fall.webp"),
    "midnight-garden": data_uri(SIG / "midnight-garden.webp"),
    "afterglow": data_uri(SIG / "afterglow.webp"),
}
COVERS = {
    "first-tide": data_uri(SIG / "first-tide-cover.webp"),
    "amber-fall": data_uri(SIG / "amber-fall-cover.webp"),
    "midnight-garden": data_uri(SIG / "midnight-garden-cover.webp"),
    "afterglow": data_uri(SIG / "afterglow-cover.webp"),
}
SVG_LOGO_INK = read_svg("luminni.svg")
SVG_LOGO_PAPER = read_svg("luminni.svg", "#f8f5ef")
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

:root {{
  --ink: #121210;
  --paper: #f8f5ef;
  --sand: #e9dfd0;
  --stone: #7a766f;
  --line: rgba(18, 18, 16, 0.18);
  --line-light: rgba(248, 245, 239, 0.22);
}}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--paper);
  color: var(--ink);
  font-family: DM, sans-serif;
  -webkit-font-smoothing: antialiased;
}}
.canvas {{
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}}
.eyebrow {{
  font: 700 18px/1.3 DM, sans-serif;
  letter-spacing: 0.22em;
  text-transform: uppercase;
}}
.bodoni {{
  font-family: Bodoni, serif;
  font-weight: 400;
  letter-spacing: -0.04em;
  line-height: 1.03;
}}
.italic {{
  font-family: Cormorant, serif;
  font-weight: 400;
  font-style: italic;
  line-height: 1.18;
}}
.logo svg {{
  display: block;
  width: 100%;
  height: auto;
}}
.mark svg {{
  display: block;
  width: 100%;
  height: 100%;
}}
.hairline {{
  height: 1px;
  background: var(--line);
  width: 100%;
}}
.hairline.light {{
  background: var(--line-light);
}}
.pill {{
  display: inline-flex;
  align-items: center;
  gap: 10px;
  border: 1px solid rgba(18,18,16,0.28);
  padding: 11px 22px;
  font: 700 15px/1 DM, sans-serif;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}}
.pill.dark {{
  background: var(--ink);
  color: var(--paper);
  border-color: var(--ink);
}}
.pill.light {{
  border-color: rgba(248,245,239,0.4);
  color: var(--paper);
}}
.grain {{
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.028;
  background-image: radial-gradient(rgba(18,18,16,0.8) 0.7px, transparent 0.7px);
  background-size: 4px 4px;
}}
"""


def page_html(body: str, extra_css: str = "") -> str:
    return f"""<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"><style>{BASE_CSS}\n{extra_css}</style></head>
<body>{body}</body>
</html>"""


CANDLES = [
    {
        "slug": "first-tide",
        "num": "01",
        "name": "First Tide",
        "family": "Fresco",
        "notes": "Sal marina · Eucalipto",
        "quote": "La primera brisa del día.",
        "desc": "Abres la ventana y entra el aire del mar. La sal marina se mezcla con el verde fresco del eucalipto.",
        "bg": "#D9E6ED",
        "accent": "#15368F",
        "form_note": "El horizonte azul",
    },
    {
        "slug": "amber-fall",
        "num": "02",
        "name": "Amber Fall",
        "family": "Dulce",
        "notes": "Calabaza · Canela · Vainilla",
        "quote": "El otoño también se siente en casa.",
        "desc": "La canela llega primero, como al abrir la puerta del horno. Luego la calabaza y un fondo suave de vainilla.",
        "bg": "#EEDFD0",
        "accent": "#B84214",
        "form_note": "Tres hojas al viento",
    },
    {
        "slug": "midnight-garden",
        "num": "03",
        "name": "Midnight Garden",
        "family": "Floral",
        "notes": "Rosa · Cereza negra · Merlot",
        "quote": "Hay flores que pertenecen a la noche.",
        "desc": "Quedan dos copas sobre la mesa y un ramo de rosas recién cortadas, con cereza negra y Merlot.",
        "bg": "#ECD8D3",
        "accent": "#93152F",
        "form_note": "El perfil de una rosa",
    },
    {
        "slug": "afterglow",
        "num": "04",
        "name": "Afterglow",
        "family": "Ahumado",
        "notes": "Arce · Clavo · Humo",
        "quote": "El calor que permanece.",
        "desc": "La leña ya es brasa. Entre las últimas hebras de humo asoma la dulzura del arce con un toque de clavo.",
        "bg": "#EBE3D7",
        "accent": "#542F1C",
        "form_note": "El último giro del humo",
    },
]


def post_01_nueva_imagen() -> str:
    marks = "".join(
        f'<div class="mark" style="width:74px;height:74px;">{SVG_MARKS[c["slug"]]}</div>'
        for c in CANDLES
    )
    return page_html(f"""
    <div class="canvas" style="background:var(--paper); padding:74px 76px 66px; justify-content:space-between; border:1px solid #e4ddd0;">
      <div class="grain"></div>
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span class="eyebrow" style="color:var(--stone);">Rebranding · 2026</span>
        <span class="eyebrow" style="color:var(--stone);">@luminni.co</span>
      </div>

      <div style="display:flex; flex-direction:column; align-items:center; text-align:center; gap:42px; margin-top:-10px;">
        <div class="logo" style="width:600px;">{SVG_LOGO_INK}</div>
        <div class="hairline" style="width:120px;"></div>
        <h1 class="bodoni" style="font-size:112px; line-height:0.98;">Nueva<br>etapa.</h1>
        <p class="italic" style="font-size:48px; color:#2b2a26; max-width:780px;">
          La forma del aroma.
        </p>
        <p style="font-size:24px; line-height:1.55; color:#55524c; max-width:650px;">
          Renovamos nuestra imagen para que puedas reconocer cada fragancia por su color y su símbolo antes de encender la mecha.
        </p>
      </div>

      <div>
        <div class="hairline" style="margin-bottom:36px;"></div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div style="display:flex; gap:28px; align-items:center;">{marks}</div>
          <div style="text-align:right;">
            <div class="eyebrow" style="font-size:15px;">Colección Signature</div>
            <div style="font-size:20px; color:var(--stone); margin-top:6px;">Barranquilla · Colombia</div>
          </div>
        </div>
      </div>
    </div>
    """)


def post_02_presentacion_coleccion() -> str:
    return page_html(f"""
    <div class="canvas" style="background:var(--paper); padding:56px 58px 58px; justify-content:space-between;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div class="logo" style="width:230px;">{SVG_LOGO_INK}</div>
        <span class="eyebrow" style="font-size:15px; color:var(--stone);">Nueva Colección</span>
      </div>

      <div style="position:relative; width:100%; height:770px; overflow:hidden; margin:34px 0 36px;">
        <img src="{IMG_COL}" style="width:100%; height:100%; object-fit:cover; object-position:center 48%;" />
      </div>

      <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:30px;">
        <div>
          <div class="eyebrow" style="font-size:15px; color:var(--stone); margin-bottom:10px;">Signature · 4 Aromas</div>
          <h1 class="bodoni" style="font-size:74px; line-height:0.98;">Cuatro formas<br>de habitar tu casa.</h1>
        </div>
        <div style="text-align:right; flex:none; padding-bottom:6px;">
          <div class="eyebrow" style="font-size:14px; color:var(--stone);">Precio lanzamiento</div>
          <div class="bodoni" style="font-size:58px; margin-top:4px;">$54.900</div>
          <div style="font-size:17px; color:var(--stone); margin-top:2px;">COP c/u · Envíos a Colombia</div>
        </div>
      </div>
    </div>
    """)


def post_03_tarjetas_esencia() -> str:
    return page_html(f"""
    <div class="canvas" style="background:var(--sand); padding:64px 66px 60px; justify-content:space-between;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span class="eyebrow" style="font-size:15px;">Nuestra esencia</span>
        <span class="eyebrow" style="font-size:15px; color:#5a554d;">01 / 04</span>
      </div>

      <div style="margin:26px 0 30px;">
        <h1 class="bodoni" style="font-size:84px; line-height:0.98;">Cada aroma<br>tiene su forma.</h1>
        <p class="italic" style="font-size:38px; color:#2b2a26; margin-top:18px; max-width:860px;">
          Antes de encender una mecha, puedes imaginar cómo huele por su color y su símbolo.
        </p>
      </div>

      <div style="width:100%; height:625px; overflow:hidden;">
        <img src="{IMG_TARJ}" style="width:100%; height:100%; object-fit:cover; object-position:center;" />
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; padding-top:24px; border-top:1px solid var(--line);">
        <div style="font-size:20px; color:#3d3a34;">Un horizonte · Tres hojas · Una rosa · Humo</div>
        <div class="logo" style="width:180px;">{SVG_LOGO_INK}</div>
      </div>
    </div>
    """)


def post_product_spotlight(c: dict) -> str:
    return page_html(f"""
    <div class="canvas" style="background:{c['bg']}; padding:62px 66px 58px; justify-content:space-between;">
      <div class="grain"></div>
      <div style="position:relative; z-index:2; display:flex; justify-content:space-between; align-items:center;">
        <div style="display:flex; align-items:center; gap:18px;">
          <div class="mark" style="width:46px; height:46px;">{SVG_MARKS[c['slug']]}</div>
          <span class="eyebrow" style="font-size:16px;">Signature {c['num']} · {c['family']}</span>
        </div>
        <div class="logo" style="width:190px;">{SVG_LOGO_INK}</div>
      </div>

      <div style="position:relative; width:100%; height:700px; display:flex; align-items:center; justify-content:center; margin:16px 0;">
        <div style="position:absolute; right:-12px; top:10px; width:290px; height:290px; opacity:0.12; pointer-events:none;" class="mark">
          {SVG_MARKS[c['slug']]}
        </div>
        <img src="{IMGS[c['slug']]}" style="width:660px; height:660px; object-fit:cover; box-shadow:0 36px 80px rgba(18,18,16,0.14);" />
      </div>

      <div style="position:relative; z-index:2;">
        <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:24px;">
          <div>
            <h1 class="bodoni" style="font-size:{'82' if len(c['name']) > 12 else '98'}px; line-height:0.96;">{c['name']}</h1>
            <p class="italic" style="font-size:38px; color:#2b2a26; margin-top:10px;">“{c['quote']}”</p>
          </div>
          <div style="text-align:right; flex:none; padding-bottom:6px;">
            <div style="font:700 13px/1 DM, sans-serif; letter-spacing:0.18em; text-transform:uppercase; color:{c['accent']};">{c['form_note']}</div>
            <div class="bodoni" style="font-size:52px; margin-top:8px;">$54.900</div>
            <div style="font-size:16px; color:#4f4c46;">COP</div>
          </div>
        </div>
        <div style="height:1px; background:rgba(18,18,16,0.18); margin:24px 0 18px;"></div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="font:700 18px/1 DM, sans-serif; letter-spacing:0.08em;">{c['notes']}</span>
          <span class="eyebrow" style="font-size:14px; color:#4a4741;">@luminni.co</span>
        </div>
      </div>
    </div>
    """)


def post_08_cita_editorial() -> str:
    marks = "".join(
        f'<div class="mark" style="width:36px;height:36px;opacity:0.9;">{SVG_MARKS[c["slug"]]}</div>'
        for c in CANDLES
    )
    return page_html(f"""
    <div class="canvas" style="background:var(--ink); color:var(--paper); padding:82px 84px 72px; justify-content:space-between;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span class="eyebrow" style="font-size:15px; color:rgba(248,245,239,0.62);">Manifiesto · LUMINNI</span>
        <span class="eyebrow" style="font-size:15px; color:rgba(248,245,239,0.62);">2026</span>
      </div>

      <div style="display:flex; flex-direction:column; gap:38px;">
        <div class="hairline light" style="width:88px;"></div>
        <h1 class="italic" style="font-size:94px; line-height:1.05; color:var(--paper); letter-spacing:-0.015em;">
          Enciende el aroma<br>que quieres<br>recordar.
        </h1>
        <p style="font-size:26px; line-height:1.58; color:rgba(248,245,239,0.74); max-width:720px;">
          Velas hechas en nuestro taller en Barranquilla. Cuatro fragancias diseñadas para transformar el ánimo de un espacio desde el primer minuto.
        </p>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; padding-top:34px; border-top:1px solid rgba(248,245,239,0.18);">
        <div class="logo" style="width:240px;">{SVG_LOGO_PAPER}</div>
        <div style="display:flex; gap:18px; align-items:center; background:#f8f5ef; padding:12px 18px;">
          {marks}
        </div>
      </div>
    </div>
    """)


def post_09_guia_aromas() -> str:
    cards = ""
    for c in CANDLES:
        cards += f"""
        <div style="background:{c['bg']}; padding:38px 34px; display:flex; flex-direction:column; justify-content:space-between;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <span class="eyebrow" style="font-size:14px; color:{c['accent']};">{c['num']} · {c['family']}</span>
            <div class="mark" style="width:68px; height:68px;">{SVG_MARKS[c['slug']]}</div>
          </div>
          <div>
            <div class="bodoni" style="font-size:48px; line-height:1.02;">{c['name']}</div>
            <div style="font:700 16px/1.4 DM, sans-serif; margin-top:10px; color:#2b2a26;">{c['notes']}</div>
            <div class="italic" style="font-size:25px; margin-top:12px; color:#45413b;">{c['quote']}</div>
          </div>
        </div>
        """
    return page_html(f"""
    <div class="canvas" style="background:var(--paper); padding:62px 58px 54px; justify-content:space-between;">
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px;">
          <span class="eyebrow" style="font-size:15px; color:var(--stone);">Guía olfativa</span>
          <div class="logo" style="width:180px;">{SVG_LOGO_INK}</div>
        </div>
        <h1 class="bodoni" style="font-size:78px; line-height:0.98;">¿Qué aroma va contigo?</h1>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; grid-template-rows:1fr 1fr; gap:18px; height:860px; margin:28px 0 24px;">
        {cards}
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid var(--line); padding-top:20px;">
        <span style="font-size:20px; color:#4d4a44;">Guarda esta guía para elegir tu próxima vela</span>
        <span style="font:700 20px/1 DM, sans-serif;">$54.900 c/u</span>
      </div>
    </div>
    """)


def post_10_precio_envio_gratis() -> str:
    thumbs = "".join(
        f'<div style="flex:1; height:210px; overflow:hidden; background:{c["bg"]};">'
        f'<img src="{IMGS[c["slug"]]}" style="width:100%;height:100%;object-fit:cover;" /></div>'
        for c in CANDLES
    )
    return page_html(f"""
    <div class="canvas" style="background:var(--sand); padding:68px 66px 60px; justify-content:space-between;">
      <div class="grain"></div>
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span class="eyebrow" style="font-size:15px;">Colección Signature</span>
        <div class="logo" style="width:200px;">{SVG_LOGO_INK}</div>
      </div>

      <div style="text-align:center; display:flex; flex-direction:column; align-items:center; gap:20px;">
        <span class="pill dark">Lanzamiento oficial</span>
        <div class="bodoni" style="font-size:168px; line-height:0.92; margin-top:12px;">$54.900</div>
        <div class="italic" style="font-size:40px; color:#2b2a26;">COP por cada vela Signature</div>
      </div>

      <div style="background:var(--ink); color:var(--paper); padding:34px 42px; display:flex; justify-content:space-between; align-items:center; gap:24px;">
        <div>
          <div class="eyebrow" style="font-size:14px; color:rgba(248,245,239,0.68);">Beneficio por trío</div>
          <div class="bodoni" style="font-size:44px; color:var(--paper); margin-top:8px;">Lleva 3 velas · Envío gratis</div>
        </div>
        <div style="text-align:right; flex:none;">
          <div style="font:700 28px/1 DM, sans-serif; color:#e9dfd0;">$164.700</div>
          <div style="font-size:16px; color:rgba(248,245,239,0.7); margin-top:6px;">Gratis desde $150.000</div>
        </div>
      </div>

      <div>
        <div style="display:flex; gap:14px; margin-bottom:26px;">{thumbs}</div>
        <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid var(--line); padding-top:20px; font-size:18px; color:#3d3a34;">
          <span>Tarjeta · PSE · Nequi · Daviplata</span>
          <span class="eyebrow" style="font-size:14px;">@luminni.co</span>
        </div>
      </div>
    </div>
    """)


def post_11_garantia_aroma() -> str:
    return page_html(f"""
    <div class="canvas" style="background:var(--paper); padding:52px;">
      <div style="border:1px solid rgba(18,18,16,0.28); height:100%; padding:64px 66px; display:flex; flex-direction:column; justify-content:space-between;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="eyebrow" style="font-size:15px; color:var(--stone);">Compra con calma</span>
          <div class="logo" style="width:190px;">{SVG_LOGO_INK}</div>
        </div>

        <div style="text-align:center; display:flex; flex-direction:column; align-items:center; gap:28px;">
          <div class="eyebrow" style="font-size:16px; letter-spacing:0.24em; color:#93152F;">Garantía de aroma</div>
          <div class="bodoni" style="font-size:172px; line-height:0.88;">10 días</div>
          <div class="hairline" style="width:110px;"></div>
          <p class="italic" style="font-size:46px; line-height:1.18; max-width:740px; color:#1c1b18;">
            Si al destapar tu vela el aroma no te enamora, te devolvemos tu dinero.
          </p>
          <p style="font-size:22px; line-height:1.58; color:#55524c; max-width:650px;">
            Tienes 10 días desde que recibes tu pedido para escribirnos. La vela solo debe estar sin encender y en su frasco original.
          </p>
        </div>

        <div style="border-top:1px solid var(--line); padding-top:26px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font:700 18px/1.3 DM, sans-serif;">Envíos con Servientrega</div>
            <div style="font-size:17px; color:var(--stone); margin-top:4px;">Desde Barranquilla a toda Colombia</div>
          </div>
          <div style="text-align:right;">
            <div style="font:700 18px/1.3 DM, sans-serif;">WhatsApp</div>
            <div style="font-size:17px; color:var(--stone); margin-top:4px;">300 311 7197</div>
          </div>
        </div>
      </div>
    </div>
    """)


def post_12_como_pedir() -> str:
    strips = "".join(
        f'<div style="flex:1; height:150px; overflow:hidden;">'
        f'<img src="{COVERS[c["slug"]]}" style="width:100%;height:100%;object-fit:cover;object-position:69% 50%;" /></div>'
        for c in CANDLES
    )
    return page_html(f"""
    <div class="canvas" style="background:var(--ink); color:var(--paper); padding:70px 72px 62px; justify-content:space-between;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div class="logo" style="width:230px;">{SVG_LOGO_PAPER}</div>
        <span class="eyebrow" style="font-size:14px; color:rgba(248,245,239,0.65);">Cómo pedir</span>
      </div>

      <div>
        <h1 class="bodoni" style="font-size:90px; line-height:0.96; color:var(--paper);">Tu casa merece<br>su propio aroma.</h1>
        <div style="margin-top:52px; display:flex; flex-direction:column; gap:28px;">
          <div style="display:flex; gap:30px; align-items:baseline; padding-bottom:26px; border-bottom:1px solid rgba(248,245,239,0.16);">
            <span class="bodoni" style="font-size:44px; color:#e9dfd0; width:64px; flex:none;">01</span>
            <div>
              <div style="font:700 26px/1.2 DM, sans-serif;">Elige tus velas Signature</div>
              <div style="font-size:20px; color:rgba(248,245,239,0.68); margin-top:6px;">$54.900 COP c/u · Lleva 3 y obtén envío gratis</div>
            </div>
          </div>
          <div style="display:flex; gap:30px; align-items:baseline; padding-bottom:26px; border-bottom:1px solid rgba(248,245,239,0.16);">
            <span class="bodoni" style="font-size:44px; color:#e9dfd0; width:64px; flex:none;">02</span>
            <div>
              <div style="font:700 26px/1.2 DM, sans-serif;">Paga seguro con Bold</div>
              <div style="font-size:20px; color:rgba(248,245,239,0.68); margin-top:6px;">Tarjeta crédito/débito, PSE, Nequi o Daviplata</div>
            </div>
          </div>
          <div style="display:flex; gap:30px; align-items:baseline;">
            <span class="bodoni" style="font-size:44px; color:#e9dfd0; width:64px; flex:none;">03</span>
            <div>
              <div style="font:700 26px/1.2 DM, sans-serif;">Recibe en la puerta de tu casa</div>
              <div style="font-size:20px; color:rgba(248,245,239,0.68); margin-top:6px;">Despacho con Servientrega · 10 días de garantía de aroma</div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div style="display:flex; gap:10px; margin-bottom:28px;">{strips}</div>
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:20px; color:rgba(248,245,239,0.86);">
          <span>WhatsApp <strong>300 311 7197</strong></span>
          <span class="eyebrow" style="font-size:15px;">DM @luminni.co</span>
        </div>
      </div>
    </div>
    """)


# --- STORIES (1080 x 1920) ---

def story_01_lanzamiento() -> str:
    return page_html(f"""
    <div class="canvas" style="background:var(--paper); padding:130px 72px 170px; justify-content:space-between; text-align:center;">
      <div style="display:flex; flex-direction:column; align-items:center; gap:26px;">
        <span class="eyebrow" style="font-size:16px; color:var(--stone);">Nueva imagen · 2026</span>
        <div class="logo" style="width:460px;">{SVG_LOGO_INK}</div>
        <p class="italic" style="font-size:44px; color:#2b2a26;">La forma del aroma.</p>
      </div>

      <div style="width:100%; height:760px; overflow:hidden; margin:16px 0;">
        <img src="{IMG_COL}" style="width:100%; height:100%; object-fit:cover; object-position:center 50%;" />
      </div>

      <div style="display:flex; flex-direction:column; align-items:center; gap:20px;">
        <h1 class="bodoni" style="font-size:84px; line-height:0.98;">Colección Signature</h1>
        <div style="font:700 30px/1 DM, sans-serif;">$54.900 COP c/u</div>
        <div style="font-size:22px; color:#55524c;">Envío gratis desde $150.000 · Garantía 10 días</div>
        <div style="height:104px;"></div>
      </div>
    </div>
    """)


def story_02_elige_aroma() -> str:
    rows = ""
    for c in CANDLES:
        rows += f"""
        <div style="background:{c['bg']}; padding:26px 34px; display:flex; align-items:center; justify-content:space-between; gap:24px;">
          <div style="display:flex; align-items:center; gap:26px;">
            <div class="mark" style="width:76px; height:76px; flex:none;">{SVG_MARKS[c['slug']]}</div>
            <div style="text-align:left;">
              <div class="eyebrow" style="font-size:13px; color:{c['accent']};">{c['family']}</div>
              <div class="bodoni" style="font-size:48px; line-height:1.04;">{c['name']}</div>
              <div style="font-size:20px; color:#45413b; margin-top:4px;">{c['notes']}</div>
            </div>
          </div>
          <img src="{IMGS[c['slug']]}" style="width:128px; height:128px; object-fit:cover; flex:none;" />
        </div>
        """
    return page_html(f"""
    <div class="canvas" style="background:var(--paper); padding:135px 64px 160px; justify-content:space-between;">
      <div style="text-align:center;">
        <span class="eyebrow" style="font-size:16px; color:var(--stone);">@luminni.co · Encuesta</span>
        <h1 class="bodoni" style="font-size:84px; line-height:0.98; margin-top:20px;">¿Cuál enciendes<br>primero?</h1>
      </div>

      <div style="display:flex; flex-direction:column; gap:18px; margin:20px 0;">
        {rows}
      </div>

      <div style="text-align:center; display:flex; flex-direction:column; align-items:center; gap:16px;">
        <div style="font-size:24px; color:#3d3a34;">Cuatro aromas · <strong>$54.900 COP</strong></div>
        <div style="height:118px;"></div>
      </div>
    </div>
    """)


def story_03_envio_gratis() -> str:
    return page_html(f"""
    <div class="canvas" style="background:var(--ink); color:var(--paper); padding:145px 72px 175px; justify-content:space-between; text-align:center;">
      <div style="display:flex; flex-direction:column; align-items:center; gap:20px;">
        <div class="logo" style="width:300px;">{SVG_LOGO_PAPER}</div>
        <span class="eyebrow" style="font-size:15px; color:rgba(248,245,239,0.66);">Promoción Signature</span>
      </div>

      <div style="display:flex; flex-direction:column; align-items:center; gap:28px;">
        <span class="pill light">Envíos a toda Colombia</span>
        <h1 class="bodoni" style="font-size:122px; line-height:0.94; color:var(--paper);">Lleva 3,<br>envío<br>gratis.</h1>
        <div class="hairline light" style="width:110px;"></div>
        <p class="italic" style="font-size:44px; color:#e9dfd0; max-width:740px;">
          Cada vela cuesta $54.900 COP.<br>Con 3 ($164.700) superas el envío gratis.
        </p>
      </div>

      <div style="display:flex; flex-direction:column; align-items:center; gap:26px;">
        <div style="width:100%; padding:30px 36px; border:1px solid rgba(248,245,239,0.22); display:flex; justify-content:space-between; font-size:20px;">
          <span>Tarjeta · PSE · Nequi</span>
          <span>Garantía 10 días</span>
        </div>
        <div style="font-size:23px; color:rgba(248,245,239,0.8);">Pide por DM o WhatsApp <strong>300 311 7197</strong></div>
      </div>
    </div>
    """)


FEED_POSTS = [
    ("01-nueva-imagen.png", post_01_nueva_imagen),
    ("02-presentacion-coleccion.png", post_02_presentacion_coleccion),
    ("03-tarjetas-esencia.png", post_03_tarjetas_esencia),
    ("04-first-tide.png", lambda: post_product_spotlight(CANDLES[0])),
    ("05-amber-fall.png", lambda: post_product_spotlight(CANDLES[1])),
    ("06-midnight-garden.png", lambda: post_product_spotlight(CANDLES[2])),
    ("07-afterglow.png", lambda: post_product_spotlight(CANDLES[3])),
    ("08-cita-editorial.png", post_08_cita_editorial),
    ("09-guia-aromas.png", post_09_guia_aromas),
    ("10-precio-y-envio-gratis.png", post_10_precio_envio_gratis),
    ("11-garantia-aroma.png", post_11_garantia_aroma),
    ("12-como-pedir.png", post_12_como_pedir),
]

STORIES = [
    ("story-01-lanzamiento.png", story_01_lanzamiento),
    ("story-02-elige-tu-aroma.png", story_02_elige_aroma),
    ("story-03-envio-gratis.png", story_03_envio_gratis),
]


def main() -> None:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        # Feed 4:5 (1080x1350)
        page = browser.new_page(viewport={"width": 1080, "height": 1350}, device_scale_factor=1)
        for name, fn in FEED_POSTS:
            page.set_content(fn(), wait_until="load")
            page.evaluate("() => document.fonts.ready")
            out = OUT / name
            page.screenshot(path=str(out), full_page=False)
            print(f"OK feed  {out.relative_to(ROOT)} ({out.stat().st_size // 1024} KB)")

        # Stories 9:16 (1080x1920)
        page.set_viewport_size({"width": 1080, "height": 1920})
        for name, fn in STORIES:
            page.set_content(fn(), wait_until="load")
            page.evaluate("() => document.fonts.ready")
            out = OUT / name
            page.screenshot(path=str(out), full_page=False)
            print(f"OK story {out.relative_to(ROOT)} ({out.stat().st_size // 1024} KB)")

        browser.close()


if __name__ == "__main__":
    main()
