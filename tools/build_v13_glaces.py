"""18 Dec 2026: clean cut-out of the 2 coupes glacées (KOS saw broken glass edges in the first version).

Run from sites/waffle Truck:  py demos/tools/build_v13_glaces.py
Why a new method: the photo has a FAKE transparency checkerboard, and the grey glass has the same colour as its light
squares, so a colour-based mask ate parts of the glass. Here the whole outline is traced by hand (smooth curves).
Output: demos/public/img/cut/glaces-coupes.webp (+ previews in demos/_qa/menu-v17/)
"""
import os

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

SRC = "images/2026-12-17-menu-v16/glaces-dame-blanche-fraise-melba.jpg"
OUT = "demos/public/img/cut/glaces-coupes.webp"
QA = "demos/_qa/menu-v17/"
os.makedirs(QA, exist_ok=True)
SS = 4  # supersampling of the traced curves

# outlines in source pixels, clockwise from the food on the left, down the bowl, stem, foot, and back up
LEFT = [(187, 318), (168, 326), (145, 336), (130, 352), (122, 375), (119, 400), (123, 419), (134, 433), (150, 450),
        (164, 468), (175, 488), (187, 508), (202, 530), (221, 555), (241, 578), (261, 597), (283, 614), (305, 626), (326, 637),
        (338, 648), (346, 661), (350, 674), (349, 687), (342, 699), (318, 706), (288, 713), (265, 725), (254, 742), (253, 760),
        (258, 779), (273, 799), (300, 816), (338, 826), (380, 828), (422, 824), (458, 812), (486, 793), (503, 774), (509, 756),
        (504, 738), (493, 721), (476, 709), (455, 703), (436, 700), (425, 686), (420, 673), (420, 660), (426, 645), (441, 631),
        (463, 617), (484, 602), (506, 583), (529, 559), (550, 533), (566, 504), (579, 477), (592, 454), (607, 434), (613, 415),
        (615, 380), (612, 345), (606, 330), (592, 317), (576, 301), (561, 289),
        # wafer, then the whipped cream from right to left
        (551, 285), (556, 272), (571, 247), (586, 220), (602, 192), (616, 170), (621, 155), (614, 142), (597, 129), (581, 125),
        (571, 133), (556, 154), (543, 178), (531, 199), (518, 223), (506, 239), (493, 239), (482, 227), (469, 207), (457, 189),
        (449, 174), (443, 162), (432, 156), (423, 147), (414, 141), (405, 142), (393, 141), (380, 133), (367, 128), (355, 132),
        (343, 141), (327, 151), (312, 156), (300, 163), (296, 174), (293, 188), (282, 205), (271, 216), (260, 228), (254, 239),
        (252, 251), (249, 267), (233, 277), (214, 289), (200, 301), (192, 312)]
RIGHT = [(680, 292), (657, 308), (635, 318), (619, 331), (611, 348), (608, 370), (611, 392), (618, 409),
         (631, 424), (647, 441), (658, 467), (669, 494), (684, 523), (704, 552), (724, 576), (746, 595), (771, 609), (799, 622),
         (811, 635), (817, 650), (817, 667), (811, 684), (799, 696), (780, 702), (758, 711), (741, 723), (730, 738), (724, 754),
         (723, 770), (730, 786), (745, 801), (770, 812), (805, 820), (840, 824), (875, 824), (907, 819), (938, 808), (962, 791),
         (976, 775), (982, 758), (981, 743), (975, 729), (966, 716), (952, 705), (935, 698), (917, 692), (905, 684), (900, 671),
         (900, 657), (906, 641), (918, 627), (937, 617), (955, 604), (977, 582), (999, 556), (1019, 526), (1038, 493), (1052, 460),
         (1066, 434), (1084, 413), (1091, 400), (1096, 370), (1096, 344), (1088, 325), (1072, 314), (1053, 307), (1043, 293), (1029, 276), (1010, 262),
         # wafer, then the whipped cream from right to left
         (1012, 250), (1024, 223), (1037, 200), (1052, 173), (1065, 152), (1075, 135), (1071, 124), (1057, 112), (1040, 106),
         (1029, 109), (1021, 121), (1008, 143), (994, 163), (983, 184), (969, 208), (955, 214), (946, 200), (936, 185), (926, 174),
         (918, 164), (906, 159), (896, 150), (886, 139), (873, 133), (858, 133), (843, 129), (831, 135), (820, 142), (811, 152),
         (794, 156), (789, 164), (779, 174), (775, 188), (765, 201), (757, 218), (741, 232), (727, 235), (715, 239), (709, 254),
         (698, 273)]


def spline(points, n=14):
    """Closed Catmull-Rom curve through the points."""
    p = np.array(points, float)
    out = []
    for i in range(len(p)):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % len(p)], p[(i + 2) % len(p)]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    return [(float((x + 0.5) * SS), float((y + 0.5) * SS)) for x, y in out]


im = Image.open(SRC).convert("RGB")
rgb = np.array(im).astype(np.float32)
H, W, _ = rgb.shape

# 1. traced outline
big = Image.new("L", (W * SS, H * SS), 0)
for outline in (LEFT, RIGHT):
    ImageDraw.Draw(big).polygon(spline(outline), fill=255)
glass = np.array(big.resize((W, H), Image.BOX)).astype(np.float32) / 255

alpha = glass

# 2. colours of the last pixels come from just inside, so no checker grey or black shows on the edge
core = ndimage.binary_erosion(alpha > 0.98, iterations=3)
idx = ndimage.distance_transform_edt(~core, return_distances=False, return_indices=True)
pulled = rgb[idx[0], idx[1]]
pulled = np.stack([ndimage.gaussian_filter(pulled[..., c], 1.2) for c in range(3)], axis=-1)
out = np.where(core[..., None], rgb, pulled)

res = Image.fromarray(np.dstack([out, alpha * 255]).clip(0, 255).astype(np.uint8), "RGBA")
res = res.crop(res.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
full = res.copy()
res.thumbnail((900, 1800), Image.LANCZOS)
res.save(OUT, quality=88, method=6)
for name, bg in (("brown", (98, 56, 30)), ("pink", (255, 0, 200))):
    q = Image.new("RGBA", full.size, bg + (255,))
    q.alpha_composite(full)
    q.convert("RGB").save(QA + f"glaces-{name}.png")
print("saved", res.size, round(os.path.getsize(OUT) / 1024), "KB")
