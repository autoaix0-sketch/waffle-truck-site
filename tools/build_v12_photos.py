"""17 Dec 2026, second round of KOS photos -> web images for Demo 2.

Run from sites/waffle Truck:  py demos/tools/build_v12_photos.py
Sources (images/2026-12-17-menu-v16/):
  glaces-dame-blanche-fraise-melba.jpg  2 coupes on a FAKE transparency checkerboard (baked into the pixels)
  churros-gobelet.jpg                   churros in a Waffle Truck kraft cup, white background
  biere-leffe.jpg                       Leffe glass, white background (white foam: not cut out, used as a card photo)
Outputs (demos/public/img/cut/):
  (glaces-coupes.webp is made by build_v13_glaces.py)
  churros-gobelet.webp   cut out (white removed)
  drink-biere-leffe.webp photo card, white turned into the cream of the other drink cards
QA previews on brown: demos/_qa/menu-v16/
"""
import os

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

SRC = "images/2026-12-17-menu-v16/"
OUT = "demos/public/img/cut/"
QA = "demos/_qa/menu-v16/"
os.makedirs(QA, exist_ok=True)


def keep_main(mask_fg, n_keep=2, min_frac=0.02):
    """Keep the biggest foreground blobs, fill their holes."""
    lab, n = ndimage.label(mask_fg)
    if n == 0:
        return mask_fg
    sizes = ndimage.sum(mask_fg, lab, range(1, n + 1))
    order = np.argsort(sizes)[::-1]
    keep = np.zeros_like(mask_fg)
    for k in order[:n_keep]:
        if sizes[k] >= min_frac * mask_fg.size:
            keep |= lab == (k + 1)
    return ndimage.binary_fill_holes(keep)


def finish(rgb, fg, name, width, feather=1.2, tighten=0):
    fg = ndimage.binary_opening(fg, iterations=2)
    if tighten:  # cut the white halo of the photo: go a bit inside, and take the edge colours from further inside
        fg = ndimage.binary_erosion(fg, iterations=tighten)
        core = ndimage.binary_erosion(fg, iterations=3)
        idx = ndimage.distance_transform_edt(~core, return_distances=False, return_indices=True)
        rgb = np.where(core[..., None], rgb, rgb[idx[0], idx[1]])
    alpha = Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(feather))
    im = Image.fromarray(rgb).convert("RGBA")
    im.putalpha(alpha)
    im = im.crop(im.getbbox())
    im.thumbnail((width, width * 2), Image.LANCZOS)
    im.save(OUT + name + ".webp", quality=86, method=6)
    qa = Image.new("RGBA", im.size, (86, 49, 26, 255))
    qa.alpha_composite(im)
    qa.convert("RGB").save(QA + name + "-qa.jpg", quality=85)
    print("saved", name, im.size, round(os.path.getsize(OUT + name + ".webp") / 1024), "KB")


# ---- 1. coupes glacées: moved to build_v13_glaces.py (18 Dec 2026, traced outline; the colour mask here broke the glass) ----

# ---- 2. churros cup on white ----
rgb = np.array(Image.open(SRC + "churros-gobelet.jpg").convert("RGB")).astype(np.int16)
whiteish = (rgb.min(axis=2) > 232) & ((rgb.max(axis=2) - rgb.min(axis=2)) < 16)
lab, _ = ndimage.label(whiteish)
border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
bg = np.isin(lab, border[border > 0])
fg = keep_main(~bg, n_keep=3, min_frac=0.003)
finish(rgb.astype(np.uint8), fg, "churros-gobelet", 700, tighten=2)

# ---- 3. Leffe glass: keep the photo, white -> card cream (multiply) ----
im = Image.open(SRC + "biere-leffe.jpg").convert("RGB")
cream = np.array([255, 241, 220]) / 255.0  # the card cream (--cream #FFF1DC): the photo is shown whole (contain) on it
arr = np.array(im).astype(np.float32) * cream
im = Image.fromarray(arr.clip(0, 255).astype(np.uint8))
# crop the empty sides so the glass fills the card like the other drink photos
w, h = im.size
im = im.crop((int(w * 0.22), int(h * 0.02), int(w * 0.78), int(h * 0.98)))
im.thumbnail((560, 900), Image.LANCZOS)
im.save(OUT + "drink-biere-leffe.webp", quality=84, method=6)
print("saved drink-biere-leffe", im.size)
