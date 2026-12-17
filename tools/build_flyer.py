"""Shop flyer "La carte" (4 A4 pages, one picture per page) -> web images for Demo 2.

Run from sites/waffle Truck:  py demos/tools/build_flyer.py
Source: images/2026-12-17-flyer/Waffle-Truck-la-carte-A4.pdf (the file printed for the truck, 7 MB).
Outputs:
  demos/public/img/flyer/page-N.webp      card size (720 px wide)
  demos/public/img/flyer/page-N-xl.webp   lightbox size (1500 px wide)
(No PDF download on the site: KOS wanted the pages only, 17 Dec 2026.)
Also: demos/public/img/cut/drink-bubble-tea.webp, the 4 bubble-tea stickers on the cream of the drink photos
(card for the drinks deck).
"""
import io
import os

import fitz  # PyMuPDF
from PIL import Image

SRC = "images/2026-12-17-flyer/Waffle-Truck-la-carte-A4.pdf"
IMG = "demos/public/img/flyer/"
os.makedirs(IMG, exist_ok=True)

doc = fitz.open(SRC)
for i, page in enumerate(doc, 1):
    xref = page.get_images(full=True)[0][0]
    im = Image.open(io.BytesIO(doc.extract_image(xref)["image"])).convert("RGB")
    print(f"page {i}: source picture {im.size}")
    for w, suffix in [(720, ""), (1500, "-xl")]:
        out = im.copy()
        out.thumbnail((w, w * 2), Image.LANCZOS)
        out.save(f"{IMG}page-{i}{suffix}.webp", quality=82, method=6)
        print("  saved", f"page-{i}{suffix}.webp", out.size, round(os.path.getsize(f"{IMG}page-{i}{suffix}.webp") / 1024), "KB")

# bubble-tea card for the drinks deck: the 4 stickers side by side on the cream of the drink photos
cream = Image.open("demos/public/img/cut/drink-frappes.webp").convert("RGB").getpixel((6, 6))
stickers = [Image.open(f"demos/public/img/cut/sticker/{n}.webp").convert("RGBA") for n in ("bt-lacte", "bt-fruits-rouges", "bt-mangue", "bt-violet")]
h = 300
stickers = [s.resize((round(s.width * h / s.height), h), Image.LANCZOS) for s in stickers]
gap = -14
W = sum(s.width for s in stickers) + gap * 3 + 60
card = Image.new("RGB", (W, h + 70), cream)
x = 30
for s in stickers:
    card.paste(s, (x, 40), s)
    x += s.width + gap
card.thumbnail((560, 560), Image.LANCZOS)
card.save("demos/public/img/cut/drink-bubble-tea.webp", quality=84, method=6)
print("saved drink-bubble-tea.webp", card.size, "cream", cream)
