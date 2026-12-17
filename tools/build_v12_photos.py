"""17 Dec 2026, second round of KOS photos -> web images for Demo 2.

Run from sites/waffle Truck:  py demos/tools/build_v12_photos.py
Sources (images/2026-12-17-menu-v16/):
  glaces-dame-blanche-fraise-melba.jpg  2 coupes on a FAKE transparency checkerboard (baked into the pixels)
  churros-gobelet.jpg                   churros in a Waffle Truck kraft cup, white background
  biere-leffe.jpg                       Leffe glass, white background (white foam: not cut out, used as a card photo)
Outputs (demos/public/img/cut/):
  glaces-coupes.webp     cut out (checkerboard removed)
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


def finish(rgb, fg, name, width, feather=1.2):
    fg = ndimage.binary_opening(fg, iterations=2)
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


# ---- 1. coupes glacées on a baked checkerboard ----
rgb = np.array(Image.open(SRC + "glaces-dame-blanche-fraise-melba.jpg").convert("RGB")).astype(np.int16)
H, W, _ = rgb.shape
gray = rgb.mean(axis=2)
# the 2 checker tones, read in the empty top-left corner
patch, pg = rgb[:90, :90].reshape(-1, 3), gray[:90, :90].ravel()
light = np.median(patch[pg > pg.mean()], axis=0)
dark = np.median(patch[pg <= pg.mean()], axis=0)
print("checker light", light, "dark", dark)
sat = rgb.max(axis=2) - rgb.min(axis=2)
# background-looking pixel: grey (low colour) and close to one of the two checker tones
d_light = np.abs(rgb - light).sum(axis=2)
d_dark = np.abs(rgb - dark).sum(axis=2)
bgish = (sat < 26) & ((d_light < 70) | (d_dark < 70))
# a dark checker square never appears inside the food or the glass: grow the background from every
# grey blob that holds dark squares (also the pockets between the 2 coupes, not touching the border)
lab, n = ndimage.label(bgish)
dark_hits = ndimage.sum((d_dark < 70) & bgish, lab, range(1, n + 1))
bg = np.isin(lab, np.flatnonzero(dark_hits > 60) + 1)
bg = ndimage.binary_closing(bg, iterations=2)
lab2, n2 = ndimage.label(~bg)
sizes = ndimage.sum(~bg, lab2, range(1, n2 + 1))
fg = np.isin(lab2, np.flatnonzero(sizes > 0.02 * bg.size) + 1)
finish(rgb.astype(np.uint8), fg, "glaces-coupes", 900)

# ---- 2. churros cup on white ----
rgb = np.array(Image.open(SRC + "churros-gobelet.jpg").convert("RGB")).astype(np.int16)
whiteish = (rgb.min(axis=2) > 232) & ((rgb.max(axis=2) - rgb.min(axis=2)) < 16)
lab, _ = ndimage.label(whiteish)
border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
bg = np.isin(lab, border[border > 0])
fg = keep_main(~bg, n_keep=3, min_frac=0.003)
finish(rgb.astype(np.uint8), fg, "churros-gobelet", 700)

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
