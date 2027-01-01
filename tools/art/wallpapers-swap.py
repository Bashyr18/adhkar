"""What lets another masjid stand in a wallpaper, and its lamps be turned down (v-wall.js, STAND):
  bare/<name>-<form>.webp   the part of the picture behind and about its masjid, as it is with none there
  lamp/<land>.webp          what the lamps alone give each masjid at night: its picture lit, less its picture unlit
  snow/<land>.webp          each masjid under snow
It reads build/wall/clean and build/wall/bare (wallpapers.py --clean, and --clean --bare), and build/wall/raw/off and
raw/snow (render.js cards), and prints where each picture's masjid and its part stand.
    python tools/art/wallpapers-swap.py [bare] [lamp] [snow]"""
import glob, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
B, OUT = os.path.join(ROOT, "build", "wall"), os.path.join(ROOT, "web", "img", "wall")
LANDS = ["classic", "sahel", "maghreb", "ottoman", "mughal", "nusantara", "khorasan", "cairo", "west", "najd", "gulf", "yemen", "swahili", "china", "modern"]
SIZE = (1800, 1869)


def ends(line):
    i = np.flatnonzero(line)
    return int(i[0]), int(i[-1]) + 1


def bare(f):
    n = os.path.basename(f)[:-4]
    im = Image.open(f).convert("RGB")
    a, b = np.asarray(im).astype(np.int16), np.asarray(Image.open(os.path.join(B, "clean", n + ".png")).convert("RGB")).astype(np.int16)
    far = np.abs(a - b).max(2) > 1
    H, W = far.shape
    # a stray point is not the masjid
    x0, x1 = ends(far.sum(0) > 2)
    y0, y1 = ends(far.sum(1) > 2)
    x0, y0, x1, y1 = max(0, x0 // 16 * 16 - 16), max(0, y0 // 16 * 16 - 16), min(W, -(-x1 // 16) * 16 + 16), min(H, -(-y1 // 16) * 16 + 16)
    o = os.path.join(OUT, "bare", n + ".webp")
    im.crop((x0, y0, x1, y1)).save(o, quality=88, method=6, use_sharp_yuv=True)
    with open(f[:-4] + ".txt") as t:
        stand = t.read().split()
    return f"'{n}': [{', '.join(stand)}, {x0}, {y0}, {x1 - x0}, {y1 - y0}], // {os.path.getsize(o) // 1024} KB"


def lamp(l):
    on = Image.open(os.path.join(ROOT, "web", "img", "today", "" if l == "classic" else l, "masjid-night-xl.webp")).convert("RGBA")
    off = Image.open(os.path.join(B, "raw", "off", l + ".png")).convert("RGBA").resize(SIZE, Image.LANCZOS)
    a, b = np.asarray(on).astype(np.float32), np.asarray(off).astype(np.float32)
    d = np.clip(a[..., :3] - b[..., :3], 0, 255) * (np.minimum(a[..., 3:], b[..., 3:]) / 255)
    o = os.path.join(OUT, "lamp", l + ".webp")
    Image.fromarray((d + 0.5).astype(np.uint8)).save(o, quality=66, method=6, use_sharp_yuv=True)
    return f"lamp {l} {os.path.getsize(o) // 1024} KB, never brighter unlit: {float(np.percentile(b[..., :3] - a[..., :3], 99.9)):.0f}"


def snow(l):
    o = os.path.join(OUT, "snow", l + ".webp")
    Image.open(os.path.join(B, "raw", "snow", l + ".png")).convert("RGBA").resize(SIZE, Image.LANCZOS).save(o, quality=73, alpha_quality=80, method=6, use_sharp_yuv=True)
    return f"snow {l} {os.path.getsize(o) // 1024} KB"


if __name__ == "__main__":
    what = sys.argv[1:] or ["bare", "lamp", "snow"]
    for w in what:
        os.makedirs(os.path.join(OUT, w), exist_ok=True)
        fs = sorted(glob.glob(os.path.join(B, "bare", "*.png"))) if w == "bare" else LANDS
        with ThreadPoolExecutor(3) as ex:
            for r in ex.map({"bare": bare, "lamp": lamp, "snow": snow}[w], fs):
                print(r, flush=True)
