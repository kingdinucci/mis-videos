"""Build static papercut sticker PNGs from the provided logos.

Logo pixels are kept as-is; a single smooth white cut edge (6 px at display size)
goes around the whole silhouette, counters filled, with a gentle fixed irregularity
and paper grain only on the white edge. Static images: no per-frame variation.
"""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SCENE = sys.argv[1]          # escena9 folder
SRC = sys.argv[2]            # folder with aglab_src.webp / experta_src.webp
OUT = sys.argv[3]            # output folder for pngs
K = 2                        # supersample vs display px
EDGE = 6 * K                 # white border width
CLOSE = 16 * K               # closing radius: merges letters into one sticker silhouette
PAD = EDGE + 8 * K


def cut_experta(path):
    """2.webp has a baked checkerboard: remove light/greyish background connected to the border."""
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.int16)
    mx, mn = im.max(2), im.min(2)
    light = (mn > 170) & ((mx - mn) < 28)
    lab, _ = ndi.label(light)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, border[border > 0])
    fg = ndi.binary_fill_holes(~bg)
    fg = ndi.binary_opening(fg, iterations=2)
    lab2, n = ndi.label(fg)
    sizes = ndi.sum(fg, lab2, range(1, n + 1))
    fg = lab2 == (np.argmax(sizes) + 1)
    fg = ndi.binary_erosion(fg, iterations=2)  # drop checker halo
    a = ndi.gaussian_filter(fg.astype(float), 0.8)
    rgba = np.dstack([im.astype(np.uint8), (np.clip(a, 0, 1) * 255).astype(np.uint8)])
    return Image.fromarray(rgba, "RGBA")


def bbox_alpha(img, thr=40):
    a = np.asarray(img.split()[-1])
    ys, xs = np.where(a > thr)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def old_visible_box(asset, box):
    """Where the old asset's visible pixels sat (display px, inside the 420x240 logo container)."""
    im = Image.open(asset).convert("RGBA")
    bl, bt, bw, bh = box
    s = min(bw / im.width, bh / im.height)
    ox, oy = bl + (bw - im.width * s) / 2, bt + (bh - im.height * s) / 2
    x0, y0, x1, y1 = bbox_alpha(im)
    return ox + x0 * s, oy + y0 * s, (x1 - x0) * s, (y1 - y0) * s


def sticker(logo, vis, seed):
    vx, vy, vw, vh = vis
    logo = logo.crop(bbox_alpha(logo))
    s = min(vw / logo.width, vh / logo.height) * K
    w, h = round(logo.width * s), round(logo.height * s)
    logo = logo.resize((w, h), Image.LANCZOS)
    W, H = w + 2 * PAD, h + 2 * PAD
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    canvas.alpha_composite(logo, (PAD, PAD))
    a = np.asarray(canvas.split()[-1]) > 110
    big = np.pad(a, CLOSE + 2)
    closed = ndi.binary_closing(big, structure=disk(CLOSE))[CLOSE + 2:-(CLOSE + 2), CLOSE + 2:-(CLOSE + 2)]
    closed = ndi.binary_fill_holes(closed | a)
    d = ndi.distance_transform_edt(~closed)
    rng = np.random.default_rng(seed)
    n = ndi.gaussian_filter(rng.standard_normal((H, W)), 14 * K)
    n = n / (np.abs(n).max() + 1e-9) * 1.6 * K          # gentle, fixed paper-cut wobble
    edge_a = np.clip(EDGE + n - d + 0.5, 0, 1)
    # paper: warm white + fiber grain only on the border
    fib = Image.open(f"{SCENE}/assets/fiber.jpg").convert("L").resize((W * 2, H * 2)).crop((W // 3, H // 3, W // 3 + W, H // 3 + H))
    g = (np.asarray(fib).astype(float) - 128) / 128
    base = np.array([252, 250, 244], float)
    paper = np.clip(base[None, None, :] * (1 + 0.06 * g[..., None]), 0, 255)
    # faint inner rim where paper meets logo, reads as a cut layer
    rim = ndi.gaussian_filter(a.astype(float), 1.2 * K)
    paper *= (1 - 0.10 * np.clip(rim - a, 0, 1))[..., None]
    out = np.dstack([paper, edge_a * 255]).astype(np.uint8)
    st = Image.fromarray(out, "RGBA")
    st.alpha_composite(canvas)  # logo on top, untouched
    # display placement (px in container)
    left = vx + (vw - w / K) / 2 - PAD / K
    top = vy + (vh - h / K) / 2 - PAD / K
    return st, dict(left=round(left, 1), top=round(top, 1), width=round(W / K, 1), height=round(H / K, 1))


def disk(r):
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r


res = {}
exp = cut_experta(f"{SRC}/experta_src.webp")
exp.save(f"{OUT}/experta_cut.png")
st, pos = sticker(exp, old_visible_box(f"{SCENE}/assets/experta-patch.png", (50, 18, 320, 204)), 11)
st.save(f"{OUT}/experta-sticker.png", optimize=True); res["experta"] = pos
ag = Image.open(f"{SRC}/aglab_src.webp").convert("RGBA")
st, pos = sticker(ag, old_visible_box(f"{SCENE}/assets/aglab.png", (34, 52, 352, 136)), 23)
st.save(f"{OUT}/aglab-sticker.png", optimize=True); res["aglab"] = pos
print(json.dumps(res))
