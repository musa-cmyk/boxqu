#!/usr/bin/env python3
"""Memotret aplikasi yang berjalan dan merangkai gambar README.  Pakai: npm run build && npx astro preview --port 4399, lalu potret.py  (butuh Pillow dan Playwright)"""
import base64, io, pathlib, re
from PIL import Image
from playwright.sync_api import sync_playwright
sini = pathlib.Path(__file__).resolve().parent; akar = sini.parents[1]; URL = "http://localhost:4399/boxqu/"
data = lambda b, j="image/png": f"data:{j};base64,{base64.b64encode(b).decode()}"
def simpan(b, nama): Image.open(io.BytesIO(b)).save(sini / f"{nama}.webp", quality=88, method=6)
with sync_playwright() as p:
    b = p.chromium.launch(); foto = {}
    for nama, w, h, tema in (("hp", 390, 780, "light"), ("laptop", 1280, 800, "light"), ("gelap", 1280, 800, "dark")):
        g = b.new_context(viewport={"width": w, "height": h}, color_scheme=tema, device_scale_factor=2 if nama == "hp" else 1.5, is_mobile=nama == "hp").new_page()
        g.goto(URL, wait_until="networkidle"); foto[nama, 1] = g.screenshot()
        if nama == "laptop": g.add_style_tag(content=".tanpa .bayang{display:none}"); g.evaluate("document.body.classList.add('tanpa')"); k = g.locator(".panggung").bounding_box(); foto["kardus", 0] = g.screenshot(clip={"x": k["x"] - 90, "y": k["y"], "width": k["width"] + 180, "height": k["height"] - 10}); g.evaluate("document.body.classList.remove('tanpa')")
        g.click("#buka"); g.wait_for_timeout(1150); foto[nama, 2] = g.screenshot(); g.wait_for_timeout(2600)
        g.evaluate("document.activeElement.blur()"); g.mouse.move(2, 2); g.wait_for_timeout(300); foto[nama, 3] = g.screenshot()
        g.fill("#cari", "foto"); g.evaluate("document.activeElement.blur()"); foto[nama, 4] = g.screenshot()
    hrf = lambda pola: data(next(akar.glob(f"node_modules/{pola}")).read_bytes(), "font/woff2")
    kotak = re.search(r"<svg.*</svg>", (akar / "src/components/Lambang.astro").read_text(), re.S)[0].replace("{ukuran}", '"92"')
    bingkai = lambda n, k: f'<div class="{k}"><img src="{data(foto[n])}"></div>'
    html = f"""<style>@font-face{{font-family:S;src:url({hrf('@fontsource/big-shoulders-stencil/files/*-latin-800-normal.woff2')})}}@font-face{{font-family:I;font-weight:400 700;src:url({hrf('@fontsource-variable/instrument-sans/files/*-latin-wght-normal.woff2')})}}
*{{box-sizing:border-box}}body{{margin:0;font-family:I;background:transparent}}img{{display:block;width:100%}}
.hp{{border:9px solid #0b1324;border-radius:38px;overflow:hidden;background:#fff}}.lap{{border:11px solid #0b1324;border-radius:18px;overflow:hidden;background:#fff}}
#banner{{position:relative;width:1600px;height:760px;background:#d3a26a;border-radius:26px;overflow:hidden;color:#2b1a08}}#banner>svg{{position:absolute;left:84px;top:150px}}
#banner h1{{position:absolute;left:84px;top:262px;margin:0;font:800 150px/1 S}}#banner p{{position:absolute;left:84px;top:430px;width:460px;margin:0;font-size:31px;line-height:1.35}}
#banner i{{position:absolute;left:0;right:0;top:0;height:34px;background:#c6f432}}#banner .lap{{position:absolute;left:610px;top:112px;width:900px}}#banner .hp{{position:absolute;left:1290px;top:206px;width:262px}}
.langkah{{width:420px}}.lebar{{width:1400px}}#tombol-buka{{display:inline-block;padding:24px 46px;border-radius:18px;background:#14213d;color:#fff;font-size:34px;font-weight:600}}
#bagikan{{position:relative;margin-top:40px;width:1200px;height:630px;background:#fff;color:#14213d;overflow:hidden}}#bagikan img{{position:absolute;left:540px;top:40px;width:640px}}#bagikan h1{{position:absolute;left:70px;top:190px;margin:0;font:800 150px/1 S}}#bagikan p{{position:absolute;left:70px;top:350px;margin:0;width:420px;font-size:32px;line-height:1.3}}#bagikan i{{position:absolute;left:0;right:0;bottom:0;height:26px;background:#c6f432}}</style>
<div id="banner"><i></i>{kotak}<h1>BoxQu</h1><p>Semua karya musa-cmyk dalam satu kardus.</p>{bingkai(('laptop', 3), 'lap')}{bingkai(('hp', 1), 'hp')}</div>
{''.join(f'<div class="langkah" id="hp-{i}">{bingkai(("hp", i), "hp")}</div>' for i in (1, 2, 3, 4))}
<div class="lebar" id="laptop-buka">{bingkai(('laptop', 2), 'lap')}</div><div class="lebar" id="laptop-gelap">{bingkai(('gelap', 3), 'lap')}</div>
<div style="height:120px"><span id="tombol-buka">Buka aplikasi</span></div><div id="bagikan"><img src="{data(foto['kardus', 0])}"><h1>BoxQu</h1><p>Semua karyaku dalam satu kardus.</p><i></i></div>"""
    g = b.new_page(viewport={"width": 1700, "height": 1200}); g.set_content(html); g.evaluate("document.fonts.ready"); g.wait_for_timeout(600)
    for n in ("banner", "hp-1", "hp-2", "hp-3", "hp-4", "laptop-buka", "laptop-gelap", "tombol-buka"): simpan(g.locator(f"#{n}").screenshot(omit_background=True), n)
    Image.open(io.BytesIO(g.locator("#bagikan").screenshot())).convert("RGB").quantize(128).save(akar / "public/bagikan.png")
    b.close()
