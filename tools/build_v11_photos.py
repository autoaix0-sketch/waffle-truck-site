"""New photos from the final shop TV menu (TV 1 v16 + TV 2 v20, 11-14 Dec 2026) -> web cut-outs for Demo 2.

Run from sites/waffle Truck:  py demos/tools/build_v11_photos.py
Sources (copied from tvvv/waffle-truck/FINAL-v10/) are kept in images/2026-12-17-menu-v16/.
- burgers HD, Area Express, 2 new bubble waffles, Salade Caesar: already transparent PNG -> trim + resize only.
- drink groups (Google Flow, cream studio background): only trimmed, shown as photos (see crop_group).
Outputs in demos/public/img/cut/ (old files are kept: Demos 01 / 03 still use them).
"""
import os

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

SRC = "images/2026-12-17-menu-v16/"
OUT = "demos/public/img/cut/"
QA = "demos/_qa/menu-v16/"
os.makedirs(QA, exist_ok=True)


def save(im, name, maxside):
    im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
    im.thumbnail((maxside, maxside), Image.LANCZOS)
    im.save(OUT + name, quality=86, method=6)
    prev = Image.new("RGB", im.size, (86, 49, 26))        # check the edges on the dark brown panel colour
    prev.paste(im, (0, 0), im)
    prev.save(QA + "cut-" + name.replace(".webp", ".png"))
    print("saved", name, im.size, round(os.path.getsize(OUT + name) / 1024), "KB")


# 1) already transparent
for src, name, side in [
    ("burger-galaxie-hd.png", "galaxie-kebab-hd.webp", 760),
    ("burger-area51-hd.png", "area-51-hd.webp", 760),
    ("burger-comete-hd.png", "comete-hd.webp", 760),
    ("area-express-cutout.png", "area-express.webp", 640),
    ("bubble-waffle-nutella-bueno-cutout.png", "bw-nutella-bueno.webp", 820),
    ("bubble-waffle-nutella-banane-cutout.png", "bw-nutella-banane.webp", 820),
    ("salade-caesar-cutout.png", "salade-caesar.webp", 640),
]:
    save(Image.open(SRC + src).convert("RGBA"), name, side)


# 2) drink groups: Google Flow pictures on a flat cream studio background. An automatic cut-out bites into the pale
#    cups (vanilla, whipped cream = same colour as the background) and leaves the floor shadow, so they are NOT cut out:
#    the site shows them as photos with rounded corners (like the Uber Eats photos). Here: trim the empty margins only.
def crop_group(src, name, side=560, pad=28):
    im = Image.open(SRC + src).convert("RGB")
    a = np.asarray(im).astype(float)
    edge = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    ref = np.median(edge, 0)
    content = np.sqrt(((a - ref) ** 2).sum(2)) > 40          # cups and props, not the soft shadow
    content = ndi.binary_opening(content, iterations=2)
    ys, xs = np.where(content)
    box = (max(xs.min() - pad, 0), max(ys.min() - pad, 0), min(xs.max() + pad, im.width), min(ys.max() + pad, im.height))
    im = im.crop(box)
    im.thumbnail((side, side), Image.LANCZOS)
    im.save(OUT + name, quality=84, method=6)
    im.save(QA + "crop-" + name.replace(".webp", ".png"))
    print("saved", name, im.size, round(os.path.getsize(OUT + name) / 1024), "KB")


for src, name in [
    ("flow-Cups_with_dr.jpg", "drink-citronnades.webp"),
    ("flow-Recreate_pro.jpg", "drink-thes-glaces.webp"),
    ("flow-Recreate_fra.jpg", "drink-frappes.webp"),
    ("flow-Milkshakes_i.jpg", "drink-milkshakes-gourmands.webp"),
    ("flow-Recreating_w.jpg", "drink-milkshakes-classiques.webp"),
]:
    crop_group(src, name)
