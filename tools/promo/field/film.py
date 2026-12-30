"""Lays the app over the flight: python film.py WORLD_DIR APP_DIR SOUND.wav OUT.mp4 [from to]     (python film.py ... --still t OUT.png)
APP_DIR holds app/ (app-list.js), typed/ and typed.json (typed.js) and words/ (words.js). Every place below is in pixels of a 1280 x 720
picture; the picture may be any size. Nothing of the app is drawn here: it is only placed, given a soft shadow, and taken away."""
import glob, json, os, subprocess, sys
from functools import lru_cache
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

F, A, SND, OUT = sys.argv[1:5]
FPS, LEAD, END = 30, 360, 92.0
W, H = Image.open(glob.glob(os.path.join(F, "*.jpg"))[0]).size
Z = W / 1280
ASK = 37.9
ease = lambda u: (lambda v: v * v * (3 - 2 * v))(min(1, max(0, u)))
out = lambda u: 1 - (1 - min(1, max(0, u))) ** 3

# name, clip starts at, seen from, to, middle x, middle y, width, and how round its shape is (None: as in the app, 0.5: a circle, "": none)
PARTS = [
    ("phrase", 7.9, 8.0, 14.7, 1000, 88, 640, ""),
    ("count", 7.9, 8.0, 14.7, 1000, 262, 236, "dial"),
    ("day", 15.0, 15.1, 21.8, 1020, 212, 376, None),
    ("rain", 24.9, 25.1, 29.9, 640, 164, 440, None),
    ("pages", 30.5, 30.8, 36.5, 1010, 360, 362, 10),
    ("verse", 46.6, 47.0, 50.9, 640, 196, 500, None),
    ("month", 52.6, 52.9, 57.2, 274, 204, 366, None),
    ("night", 54.6, 54.9, 57.2, 274, 460, 366, None),
    ("ask", 57.6, 57.7, 61.1, 316, 140, 440, None),
    ("answer", 58.9, 59.1, 61.1, 316, 292, 440, None),
    ("rest", 61.2, 61.4, 63.7, 316, 246, 440, None),
    ("road", 63.9, 64.1, 66.7, 970, 172, 440, None),
    ("qibla", 68.2, 68.4, 71.9, 306, 300, 340, "round"),
    ("deed", 72.0, 72.2, 74.5, 310, 262, 440, None),
]
WORDS = [(0, 8.6, 14.4), (1, 15.4, 21.4), (2, 25.6, 29.6), (3, 31.2, 36.2), (4, 53.2, 57.0), (5, 57.9, 61.0), (6, 61.5, 63.6), (7, 64.3, 71.6)]
WHEN = [0.45, 1.2, 1.5, 2.05, 2.55, 3.0, 3.4, 3.7, 3.95, 4.25, 4.52, 4.78, 5.05, 5.2, 5.35, 5.6, 5.85, 6.05, 6.2, 6.35]
TITLE = 86.2


def arr(im):
    """colour already weighed by how much of it there is"""
    a = np.asarray(im, np.float32) / 255
    return np.dstack([a[..., :3] * a[..., 3:], a[..., 3]])


def shape(w, h, r):
    m = Image.new("L", (w * 2, h * 2))
    ImageDraw.Draw(m).rounded_rectangle([1, 1, w * 2 - 2, h * 2 - 2], r * 2, fill=255)
    return m.resize((w, h), Image.LANCZOS)


@lru_cache(None)
def info(name):
    return json.load(open(os.path.join(A, "app", name, "part.json"))), len(glob.glob(os.path.join(A, "app", name, "*.png")))


@lru_cache(None)
def shade(w, h, r, soft, much):
    """what a card in front of the land takes from its light"""
    p = round(soft * 3)
    a = Image.new("L", (w + 2 * p, h + 2 * p))
    a.paste(shape(w, h, r), (p, round(p + 7 * Z)))
    return p, np.asarray(a.filter(ImageFilter.GaussianBlur(soft)), np.float32) / 255 * much


@lru_cache(6)
def cut(name, k, width, kind):
    j, n = info(name)
    im = Image.open(os.path.join(A, "app", name, f"{min(k, n - 1):04d}.png")).convert("RGBA")
    w = round(width * Z)
    h = round(w * im.height / im.width)
    im = Image.fromarray(np.asarray(im)).convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA")
    css = w / j["width"]
    if kind in ("dial", "round"):
        r = w / 2 - (j["pad"] - (9 if kind == "round" else 12)) * css
        m = Image.new("L", (w * 2, h * 2))
        ImageDraw.Draw(m).ellipse([w - 2 * r, h - 2 * r, w + 2 * r, h + 2 * r], fill=255)
        m = m.resize((w, h), Image.LANCZOS)
        if kind == "round":
            im.putalpha(Image.fromarray(np.minimum(np.asarray(im.getchannel("A")), np.asarray(m))))
        return arr(im), r
    if kind != "":
        r = (j["round"] if kind is None else kind) * css
        im.putalpha(Image.fromarray(np.minimum(np.asarray(im.getchannel("A")), np.asarray(shape(w, h, r)))))
        return arr(im), r
    return arr(im), None


def lay(a, p, x, y, g):
    """p on a with its middle at x, y (pixels of the picture), as much as g"""
    h, w = p.shape[:2]
    x, y = round(x - w / 2), round(y - h / 2)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0:
        return
    q, b = p[y0 - y : y1 - y, x0 - x : x1 - x], a[y0:y1, x0:x1]
    b *= 1 - q[..., 3:] * g
    b += q[..., :3] * g


def dark(a, m, x, y, g):
    h, w = m.shape
    x, y = round(x - w / 2), round(y - h / 2)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 > x0 and y1 > y0:
        a[y0:y1, x0:x1] *= 1 - m[y0 - y : y1 - y, x0 - x : x1 - x, None] * g


def glow(p, soft, much):
    """the soft dark behind letters that stand on the sky"""
    n = round(soft * 3)
    m = np.pad(p[..., 3], n)
    m = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(soft))
    return np.minimum(1, np.asarray(m, np.float32) / 255 * 1.5) * much


def frosted(a, x, y, r, g):
    """glass stands before the land: what is behind it is soft and darker"""
    n = round(r) + 2
    x, y = round(x), round(y)
    b = a[y - n : y + n, x - n : x + n]
    im = Image.fromarray((np.clip(b, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14 * Z))
    m = Image.new("L", (4 * n, 4 * n))
    ImageDraw.Draw(m).ellipse([2 * n - 2 * r, 2 * n - 2 * r, 2 * n + 2 * r, 2 * n + 2 * r], fill=255)
    m = np.asarray(m.resize((2 * n, 2 * n), Image.LANCZOS), np.float32)[..., None] / 255 * g
    b += (np.asarray(im, np.float32) / 255 * 0.34 + np.array([0.012, 0.014, 0.022], np.float32) - b) * m


@lru_cache(None)
def word(i, scale=1.0):
    im = Image.open(os.path.join(A, "words", f"{i}.png")).convert("RGBA").convert("RGBa")
    p = arr(im.resize((round(im.width * Z * scale / 3), round(im.height * Z * scale / 3)), Image.LANCZOS).convert("RGBA"))
    return p, glow(p, 9 * Z, 0.5), glow(p, 2.2 * Z, 0.4)


@lru_cache(None)
def typed(i):
    says = json.load(open(os.path.join(A, "typed.json"), encoding="utf8"))
    got = []
    for k in (1, 0):
        if k == 0 and i < 2:
            continue
        x, y, w, h = says[i]["at"][k]
        im = Image.open(os.path.join(A, "typed", f"{i:02d}.png")).convert("RGB").crop([round(v * 4) for v in (x, y, x + w, y + h)])
        s = 1.42 * Z / 4
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS).convert("RGBA")
        im.putalpha(shape(im.width, im.height, im.height / 2 if k == 0 else 18 * 1.42 * Z))
        got.append(arr(im))
    return got


def frame(i):
    t = i / FPS
    a = np.asarray(Image.open(os.path.join(F, f"{LEAD + i:05d}.jpg")), np.float32) / 255
    a = a.copy()
    if t >= TITLE - 0.6:
        # the room goes down a little for the name
        x = np.linspace(0, 1, W, dtype=np.float32)[None, :, None]
        a *= 1 - ease((t - TITLE + 0.6) / 1.2) * (0.22 + 0.42 * np.clip((x - 0.46) / 0.3, 0, 1))
    for name, clip, on, off, x, y, w, kind in PARTS:
        if not on <= t < off:
            continue
        g = ease((t - on) / 0.38) * ease((off - t) / 0.34)
        if g <= 0.002:
            continue
        up = (1 - out((t - on) / 0.55)) * 16 * Z
        k = int(round((t - clip) * FPS))
        if name == "pages":
            turned(a, k, x * Z, y * Z + up, w, kind, g)
            continue
        p, r = cut(name, max(0, k), w, kind)
        if kind == "":
            dark(a, glow(p, 16 * Z, 0.62), x * Z, y * Z + up, g)
            dark(a, glow(p, 3 * Z, 0.4), x * Z, y * Z + up, g)
        elif kind == "dial":
            frosted(a, x * Z, y * Z + up, r, g)
        else:
            s, m = shade(p.shape[1], p.shape[0], r, 17 * Z, 0.55)
            dark(a, m, x * Z, y * Z + up, g)
        lay(a, p, x * Z, y * Z + up, g)
    if ASK + WHEN[0] <= t < ASK + 7.9:
        s = t - ASK
        g = ease((s - WHEN[0]) / 0.45) * (1 - ease((s - 7.4) / 0.5))
        got = typed(max(k for k, v in enumerate(WHEN) if s >= v))
        top = 54 * Z
        for p in got:
            y = top + p.shape[0] / 2
            _, m = shade(p.shape[1], p.shape[0], p.shape[0] / 2, 17 * Z, 0.5)
            dark(a, m, W / 2, y, g)
            lay(a, p, W / 2, y, g)
            top += p.shape[0] + 12 * Z
    for n, on, off in WORDS:
        if on <= t < off:
            g = ease((t - on) / 0.5) * ease((off - t) / 0.4)
            p, m1, m2 = word(n)
            x, y = 64 * Z + p.shape[1] / 2, 646 * Z + (1 - out((t - on) / 0.7)) * 8 * Z
            dark(a, m1, x, y, g)
            dark(a, m2, x, y, g)
            lay(a, p, x, y, g)
    if t >= TITLE:
        g = ease((t - TITLE) / 0.9)
        p, m1, _ = word("end")
        lay(a, p, 1100 * Z, 344 * Z + (1 - out((t - TITLE) / 1.2)) * 12 * Z, g)
    a *= ease((t + 0.05) / 0.5) * ease((END - t) / 0.7)
    return np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8).tobytes()


TURN = [63, 126]


def turned(a, k, x, y, w, kind, g):
    """the next page comes from the left and pushes the last one out, as they do under a thumb: solid, side by side, never one through the other"""
    n = 15
    at = next((q for q in TURN if q <= k < q + n), None)
    p, r = cut("pages", max(0, k if at is None else at + n), w, kind)
    if at is not None:
        old, new = (np.pad(cut("pages", z, w, None)[0][:, 3:-3], ((0, 0), (3, 3), (0, 0)), mode="edge") for z in (at - 1, at + n))
        c = round(ease((k - at) / n) * p.shape[1])
        q = np.concatenate([new, old], 1)[:, p.shape[1] - c : 2 * p.shape[1] - c, :3]
        m = np.asarray(shape(p.shape[1], p.shape[0], r), np.float32)[..., None] / 255
        p = np.concatenate([q * m, m], 2)
    _, m = shade(p.shape[1], p.shape[0], r, 17 * Z, 0.5)
    dark(a, m, x, y, g)
    lay(a, p, x, y, g)


if __name__ == "__main__":
    if "--still" in sys.argv:
        i = sys.argv.index("--still")
        for t in sys.argv[i + 1].split(","):
            Image.frombytes("RGB", (W, H), frame(round(float(t) * FPS))).save(sys.argv[i + 2].replace("%", t))
        sys.exit()
    lo, hi = (float(v) for v in sys.argv[5:7]) if len(sys.argv) > 6 else (0, END)
    ff = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-ss", str(lo), "-i", SND]
        + "-c:v libx264 -crf 16 -preset medium -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf scale=out_color_matrix=bt709 -c:a aac -b:a 256k -shortest -movflags +faststart".split()
        + [OUT],
        stdin=subprocess.PIPE,
    )
    with Pool(8) as pool:
        for b in pool.imap(frame, range(round(lo * FPS), round(hi * FPS)), 4):
            ff.stdin.write(b)
    ff.stdin.close()
    sys.exit(ff.wait())
