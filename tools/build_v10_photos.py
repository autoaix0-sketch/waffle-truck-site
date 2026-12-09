"""3 photos from the new shop menu (TV v10, 9 Dec 2026) -> transparent web cut-outs for Demo 2.

Run from sites/waffle Truck:  py demos/tools/build_v10_photos.py
Sources (copied from tvvv/waffle-truck/FINAL-v10/photos/) are kept in images/2026-12-09-menu-v10/.
- chocolat-nutella, beignets: the originals are already transparent -> trim + resize only.
- menu-enfant: flat brown studio background -> removed by flood fill from the borders.
Outputs in demos/public/img/cut/: chocolat-nutella.webp, beignets-v10.webp, menu-enfant.webp
(cutout.py only removes grey checkerboards, so it does not fit these photos.)
"""
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

SRC = "images/2026-12-09-menu-v10/"
OUT = "demos/public/img/cut/"
MAX = 800


def save(im, name):
    im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
    im.thumbnail((MAX, MAX), Image.LANCZOS)
    im.save(OUT + name, quality=86, method=6)
    prev = Image.new("RGB", im.size, (86, 49, 26))       # check the edges on the new dark brown
    prev.paste(im, (0, 0), im)
    prev.save(f"demos/_qa/menu-v10/cut-{name.replace('.webp', '.png')}")
    print("saved", name, im.size)


for src, name in [("chocolat-nutella-original.webp", "chocolat-nutella.webp"), ("beignets-original.webp", "beignets-v10.webp")]:
    save(Image.open(SRC + src).convert("RGBA"), name)

# menu enfant: brown background, a soft vignette, no hard checker
im = Image.open(SRC + "menu-enfant-original.jpg").convert("RGB")
a = np.asarray(im).astype(float)
edge = np.concatenate([a[:4].reshape(-1, 3), a[-4:].reshape(-1, 3), a[:, :4].reshape(-1, 3), a[:, -4:].reshape(-1, 3)])
ref = np.median(edge, 0)
# background = brownish, dark, close to the border colour (food is lighter / more saturated)
dist = np.sqrt(((a - ref) ** 2).sum(2))
cand = dist < 38
lab, _ = ndi.label(cand)
border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
fg = ~np.isin(lab, border[border > 0])
fg = ndi.binary_opening(fg, iterations=2)
lab2, n2 = ndi.label(fg)
sizes = ndi.sum(fg, lab2, range(1, n2 + 1))
fg = np.isin(lab2, [i + 1 for i, s in enumerate(sizes) if s >= fg.size * 0.003])
fg = ndi.binary_fill_holes(fg)
fg = ndi.binary_erosion(fg, iterations=1)
mask = Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0))
out = im.copy()
out.putalpha(mask)
save(out, "menu-enfant.webp")
print("menu-enfant border colour", ref.round())

# Cafés panel picture (9 Dec 2026, KOS): one clean picture of the frappé + the Nutella hot chocolate,
# made in Google Flow (Nano Banana 3) from the 2 real photos, transparent background, downloaded at 2K.
save(Image.open(SRC + "flow-cafes-frappe-chocolat-2k.png").convert("RGBA"), "cafes-frappe-chocolat.webp")
