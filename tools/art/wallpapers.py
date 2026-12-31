"""The eleven wallpapers. Each is composed three times, for a phone (4320 x 9600), a tablet (6400 x 6400, which survives being
turned) and a desktop (7680 x 4320): never one picture cut to fit another. The masjids, the dome and the lantern are the
app's own models, drawn large by tools/art/render.js into build/wall/raw; everything else is made here.

    python tools/art/wallpapers.py [names] [--form phone,tablet,desk] [--scale 0.2] [--out DIR]
"""
import argparse, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d, zoom, map_coordinates

Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
RAW = os.path.join(ROOT, "build", "wall", "raw")
FORMS = {"phone": (4320, 9600), "tablet": (6400, 6400), "desk": (7680, 4320)}


# ---------- colour ----------
def lin(c):
    c = np.asarray(c, np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055).astype(np.float32)


def hx(h):
    return np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)


M1 = np.array([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]])
M2 = np.array([[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.4072456426, -0.8086757660]])


def lab(h):
    return M2 @ np.cbrt(M1 @ lin(hx(h)))


def ramp(t, stops):
    """a colour for each t, in linear light; the steps between the stops are even to the eye and have no corners"""
    from scipy.interpolate import PchipInterpolator

    at = [s[0] for s in stops]
    f = PchipInterpolator(at, np.stack([lab(s[1]) for s in stops]), axis=0)
    L = f(np.clip(t, at[0], at[-1]))
    return np.clip(((L @ np.linalg.inv(M2).T) ** 3) @ np.linalg.inv(M1).T, 0, None).astype(np.float32)


class Page:
    clean = False

    def __init__(s, form, scale):
        s.form = form
        s.W, s.H = (int(round(v * scale)) for v in FORMS[form])
        s.k = scale
        s.m = min(s.W, s.H)
        s.y = np.linspace(0, 1, s.H, dtype=np.float32)
        s.x = np.linspace(0, 1, s.W, dtype=np.float32)
        s.r = np.random.default_rng(1448)

    def pick(s, phone, tablet, desk):
        return {"phone": phone, "tablet": tablet, "desk": desk}[s.form]

    def sky(s, stops):
        s.im = np.repeat(ramp(s.y, stops)[:, None, :], s.W, 1).copy()
        return s

    def dist(s, cx, cy, sx=1.0, sy=1.0):
        """distance from a point, in shorter sides"""
        return np.hypot((s.x[None, :] * s.W - cx * s.W) / s.m / sx, (s.y[:, None] * s.H - cy * s.H) / s.m / sy)

    def glow(s, cx, cy, r, colour, a, p=2.0, sx=1.0, sy=1.0, mask=None):
        g = a * np.exp(-((s.dist(cx, cy, sx, sy) / r) ** p))
        if mask is not None:
            g = g * mask
        s.im += g[..., None].astype(np.float32) * lin(hx(colour))

    def noise(s, cells, seed, octaves=4, stretch=1.0):
        """soft noise in 0..1; cells: how many across the shorter side"""
        r = np.random.default_rng(seed)
        out = np.zeros((s.H, s.W), np.float32)
        a = 1.0
        t = 0.0
        for o in range(octaves):
            ny, nx = max(2, int(cells * s.H / s.m) + 3), max(2, int(cells * s.W / s.m / stretch) + 3)
            g = r.random((ny + 3, nx + 3)).astype(np.float32)
            yy = np.linspace(1, ny, s.H)
            xx = np.linspace(1, nx, s.W)
            # separable cubic: rows, then columns
            z = zoom_axis(zoom_axis(g, yy, 0), xx, 1)
            out += a * z
            t += a
            a *= 0.5
            cells *= 2.03
        return np.clip(out / t, 0, 1)

    def line(s, cells, seed, octaves=5, fall=0.5):
        """a wandering height across the picture, about 0"""
        r = np.random.default_rng(seed)
        o = np.zeros(s.W)
        a = 1.0
        for _ in range(octaves):
            n = max(2, int(cells * s.W / s.m) + 4)
            g = r.random(n + 3) - 0.5
            o += a * zoom_axis(g[None], np.linspace(1, n, s.W), 1)[0]
            a *= fall
            cells *= 2.1
        return o.astype(np.float32)

    def below(s, edge, soft=1.0):
        """1 under a line given in parts of the height"""
        yy = np.arange(s.H, dtype=np.float32)[:, None]
        return np.clip((yy - edge[None, :] * s.H) / soft + 0.5, 0, 1)

    def mix(s, mask, colour):
        c = colour if isinstance(colour, np.ndarray) else lin(hx(colour))
        s.im += (c - s.im) * (mask if mask.ndim == 3 else mask[..., None])

    def art(s, name, width, crop=None):
        """a model's picture at so many pixels across: linear light, premultiplied, and its cover"""
        im = Image.open(os.path.join(RAW, name + ".png")).convert("RGBA")
        if crop:
            im = im.crop(crop)
        a = np.asarray(im).astype(np.float32) / 255
        c = lin(a[..., :3]) * a[..., 3:]
        a = np.concatenate([c, a[..., 3:]], 2)
        h = round(width * a.shape[0] / a.shape[1])
        return np.stack([np.asarray(Image.fromarray(a[..., i]).resize((round(width), h), Image.LANCZOS if width < im.width else Image.BICUBIC)) for i in range(4)], 2).clip(0, 1)

    def put(s, a, x, y, tint=None, light=1.0, fade=None):
        """x, y: where its left top stands, in pixels"""
        x, y = int(round(x)), int(round(y))
        h, w = a.shape[:2]
        x0, y0, x1, y1 = max(0, x), max(0, y), min(s.W, x + w), min(s.H, y + h)
        if x1 <= x0 or y1 <= y0:
            return
        p = a[y0 - y : y1 - y, x0 - x : x1 - x]
        al = p[..., 3:]
        c = p[..., :3] * light
        if tint:
            c = c * (1 - tint[1]) + lin(hx(tint[0])) * al * tint[1]
        if fade is not None:
            f = fade[y0 - y : y1 - y, None, None]
            c, al = c * f, al * f
        s.im[y0:y1, x0:x1] = s.im[y0:y1, x0:x1] * (1 - al) + c

    def stars(s, n, top, bottom, seed=3, light=1.0, size=1.0):
        r = np.random.default_rng(seed)
        n = int(n * s.W * s.H / s.m / s.m)
        for i in range(n):
            y = top + (bottom - top) * r.random() ** 1.35
            x = r.random()
            b = r.random() ** 6
            q = (0.00042 + 0.0011 * b) * s.m * size
            a = light * (0.22 + 0.9 * b) * (1 - ((y - top) / (bottom - top)) ** 2)
            tone = [(0.80, 0.88, 1.0), (1, 0.97, 0.92), (1, 0.86, 0.7)][int(r.random() ** 1.5 * 3)]
            s.dot(x * s.W, y * s.H, q, a, tone)

    def dot(s, x, y, q, a, tone):
        R = int(max(2, q * 6)) + 1
        x0, y0 = int(x) - R, int(y) - R
        X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(s.W, x0 + 2 * R), min(s.H, y0 + 2 * R)
        if X1 <= X0 or Y1 <= Y0:
            return
        yy, xx = np.mgrid[Y0:Y1, X0:X1]
        d = np.hypot(xx + 0.5 - x, yy + 0.5 - y) / max(q, 0.45)
        g = a * min(1, (q / 0.45) ** 2) * (np.exp(-d * d * 0.8) + 0.05 * np.exp(-d * 0.9))
        s.im[Y0:Y1, X0:X1] += g[..., None].astype(np.float32) * np.array(tone, np.float32)

    def moon(s, cx, cy, R, turn=-14):
        """how light each part of the moon's face is, from the app's own picture of it"""
        im = Image.open(os.path.join(ROOT, "web", "img", "today", "moon.webp")).convert("RGBA").rotate(turn, Image.BICUBIC)
        a = np.asarray(im).astype(np.float32) / 255
        al = (a[..., 3] > 0.98).astype(np.float32)
        # beyond the rim the light of the rim goes on, so no dark ring is drawn in
        wide = gaussian_filter(a[..., :3].mean(2) * al, 6) / np.maximum(gaussian_filter(al, 6), 1e-3)
        g = gaussian_filter(np.where(al > 0, a[..., :3].mean(2), wide), 0.8)
        k = g.shape[0] / (2 * R * s.m)
        yy = (np.arange(s.H, dtype=np.float32) + 0.5 - cy * s.H) * k + g.shape[0] / 2 - 0.5
        xx = (np.arange(s.W, dtype=np.float32) + 0.5 - cx * s.W) * k + g.shape[1] / 2 - 0.5
        rows = zoom_axis(g, np.clip(yy, 1, g.shape[0] - 3), 0)
        return zoom_axis(rows, np.clip(xx, 1, g.shape[1] - 3), 1)

    def done(s, grain=0.0045, vignette=0.0):
        # the app keeps them without grain, which cannot be packed small, and lays it on as one is saved (Wall.java, v-wall.js)
        if s.clean:
            grain = 0
        if vignette:
            d = s.dist(0.5, 0.5, s.W / s.m, s.H / s.m)
            s.im *= (1 - vignette * np.clip(d * 1.5, 0, 1) ** 3)[..., None]
        out = np.empty((s.H, s.W, 3), np.uint8)
        for y in range(0, s.H, 512):
            c = srgb(s.im[y : y + 512])
            g = s.r.standard_normal(c.shape[:2], np.float32)[..., None] * grain
            t = 0 if s.clean else s.r.random(c.shape, np.float32) - s.r.random(c.shape, np.float32)
            out[y : y + 512] = np.clip((c + g) * 255 + t + 0.5, 0, 255).astype(np.uint8)
        return Image.fromarray(out)


def zoom_axis(g, at, axis):
    """a cubic through the points of one axis"""
    g = np.moveaxis(g, axis, 0)
    i = np.floor(at).astype(int)
    f = (at - i).astype(np.float32).reshape((-1,) + (1,) * (g.ndim - 1))
    i = np.clip(i, 1, g.shape[0] - 3)
    a, b, c, d = g[i - 1], g[i], g[i + 1], g[i + 2]
    # a smoothing cubic: no overshoot
    o = ((1 - f) ** 3 * a + (3 * f**3 - 6 * f**2 + 4) * b + (-3 * f**3 + 3 * f**2 + 3 * f + 1) * c + f**3 * d) / 6
    return np.moveaxis(o, 0, axis)


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------- the eleven ----------
FOOT = 1.0  # a masjid's picture ends at its foot


def fajr(p):
    """First light on still water."""
    hz = p.pick(0.655, 0.63, 0.63)
    p.sky([(0, "#060a1d"), (hz * 0.42, "#101a44"), (hz * 0.70, "#2b3068"), (hz * 0.86, "#6b4e80"), (hz * 0.95, "#c58079"), (hz, "#f2bd8c"), (1, "#f2bd8c")])
    p.glow(0.5, hz, 0.5, "#ffc98f", 0.35, 2, p.pick(1.0, 1.2, 1.6), 0.28)
    p.stars(34, 0, hz * 0.55, 5, 0.6)
    n = int(hz * p.H)
    sx, sy = p.pick((0.74, 0.43), (0.70, 0.33), (0.68, 0.27))
    p.dot(sx * p.W, sy * p.H, 0.0021 * p.m, 2.2, (1, 0.96, 0.88))
    p.glow(sx, sy, 0.02, "#cfd8ff", 0.10, 1.2)
    # far hills, then the spit of land
    for k, (h, c, seed) in enumerate([(0.013, "#4a3c70", 4)]):
        e = hz - p.m / p.H * (h * (0.55 + 1.2 * np.abs(p.line(1.6 + k, seed)))) * sm(0, 0.25, np.abs(p.x - 0.5) + 0.04)
        p.mix(p.below(e) * p.below(np.full(p.W, 2 * hz - 0.9999999), 1)[0:1] ** 0, c)
    w = p.pick(0.42, 0.29, 0.36) * p.m
    a = p.art("classic-blue", w)
    p.put(a, p.W / 2 - w * 0.5, n - a.shape[0] + 0.012 * w, light=1.05)
    spit = hz - 0.0016 * p.m / p.H * (1 + p.line(9, 21)) * np.exp(-(((p.x - 0.5) * p.W / w / 1.25) ** 4)) + 0.0014 * p.m / p.H
    # the water: the sky above it, turned over, drawn out and darker with depth
    d = np.arange(p.H - n)
    src = np.clip(n - 1 - d * 1.0, 0, n - 1).astype(int)
    rip = p.noise(60, 31, 3, 14)[n:, :] - 0.5
    amp = 0.0020 * p.m + 0.020 * d[:, None]
    yy = np.clip(src[:, None] + rip * amp * 2.0, 0, n - 1).astype(np.int32)
    xx = np.clip(np.arange(p.W)[None, :] + (p.noise(24, 32, 2, 8)[n:, :] - 0.5) * amp * 0.5, 0, p.W - 1).astype(np.int32)
    wat = p.im[yy, xx]
    depth = (d / max(1, len(d)))[:, None, None]
    wat = wat * (0.80 - 0.34 * depth) * np.array([0.92, 0.97, 1.06], np.float32)
    sheen = (p.noise(90, 33, 2, 30)[n:, :] - 0.5)[..., None]
    p.im[n:] = wat * (1 + 0.22 * sheen * np.exp(-depth * 3))
    shore = np.clip(1 - np.abs((np.arange(p.H)[:, None] - (n + 0.0008 * p.m)) / (0.0016 * p.m * np.exp(-(((p.x[None] - 0.5) * p.W / w / 0.85) ** 6)) + 1e-3)), 0, 1)
    p.mix(shore * 0.9, "#1a1430")
    return p.done(vignette=0.16)


def hilal(p):
    """The new moon, just after sunset."""
    p.sky([(0, "#04060f"), (0.30, "#091030"), (0.55, "#191c4c"), (0.74, "#43326a"), (0.86, "#93587a"), (0.95, "#dc9a83"), (1, "#eeb28f")])
    cx, cy = p.pick((0.5, 0.455), (0.5, 0.42), (0.68, 0.40))
    R = p.pick(0.150, 0.105, 0.135) * p.m
    bare = p.im.copy()
    p.stars(55, 0, 0.6, 12, 0.6)
    yy, xx = np.mgrid[0 : p.H, 0 : p.W].astype(np.float32)
    x, y = (xx - cx * p.W) / R, (yy - cy * p.H) / R
    rr = np.hypot(x, y)
    soft = 1.2 / R
    disc = np.clip((1 - rr) / soft + 0.5, 0, 1)
    # lit from where the sun went down
    ang = np.deg2rad(52)
    phase = np.deg2rad(31)
    z = np.sqrt(np.clip(1 - rr * rr, 0, 1))
    lx, ly, lz = np.sin(phase) * np.cos(ang), np.sin(phase) * np.sin(ang), -np.cos(phase)
    relief = (p.noise(34, 77, 4) - 0.5) * 0.16 + (p.noise(9, 78, 3) - 0.5) * 0.18
    lit = np.clip((x * lx + y * ly + z * lz) * 3.1 + relief * 0.5, 0, 1) ** 0.75
    p.glow(cx + 0.45 * R / p.W, cy + 0.6 * R / p.H, 0.16, "#ffdcae", 0.16, 1.1)
    p.glow(cx, cy, 0.40, "#8a7bd0", 0.07, 1.4)
    near = np.clip(1.6 - rr, 0, 1) > 0.55
    p.im[near] = bare[near]
    p.glow(cx + 0.45 * R / p.W, cy + 0.6 * R / p.H, 0.16, "#ffdcae", 0.16, 1.1, mask=near)
    p.glow(cx, cy, 0.40, "#8a7bd0", 0.07, 1.4, mask=near)
    # the dark of it still shows its seas, faintly, by the light the earth sends back
    ash = p.moon(cx, cy, R / p.m, 20) - 0.66
    p.mix(disc, p.im * 0.55 + lin(hx("#2a3160")) * np.clip(0.34 + 0.25 * relief + 1.05 * ash, 0.06, 1.2)[..., None])
    p.im += (disc * lit)[..., None] * np.array([1.12, 0.98, 0.80], np.float32)
    # three folds of dune, each with a lit back
    base = p.pick(0.865, 0.83, 0.80)
    for k, (dy, h, top, bot, seed) in enumerate([(0.0, 0.050, "#6b4470", "#3a2a56", 6), (0.050, 0.060, "#43305e", "#1e1a3e", 14), (0.115, 0.075, "#231d43", "#0a0b1f", 23)]):
        e = base + dy * p.pick(1, 1.1, 1.35) - h * p.m / p.H * p.pick(1, 1.0, 1.0) * p.line(0.85 + 0.25 * k, seed, 3, 0.32) * 1.5
        m = p.below(e, 1.5)
        t = np.clip((p.y[:, None] - e[None]) / (0.11 * p.m / p.H * 1.4), 0, 1)
        c = ramp(t.ravel(), [(0, top), (1, bot)]).reshape(p.H, p.W, 3)
        p.mix(m, c)
    return p.done(vignette=0.12)


def sahel(p):
    """Clay, and a low sun."""
    hz = p.pick(0.735, 0.70, 0.74)
    p.sky([(0, "#6b2c25"), (hz * 0.30, "#9d4630"), (hz * 0.62, "#d07a4b"), (hz * 0.88, "#efb07a"), (hz, "#f8d3a2"), (1, "#f8d3a2")])
    cx = p.pick(0.5, 0.5, 0.64)
    w = p.pick(0.50, 0.34, 0.42) * p.m
    R = p.pick(0.27, 0.19, 0.24)
    sy = hz - p.pick(0.36, 0.25, 0.31) * p.m / p.H
    d = p.dist(cx, sy)
    p.glow(cx, sy, R * 2.2, "#ffd9a0", 0.12, 1.4)
    # through the dust its edge is soft, and it melts towards the ground
    p.glow(cx, sy, R * 1.16, "#ffdfae", 0.10, 5)
    low = np.clip((p.y[:, None] - sy) / (R * p.m / p.H), 0, 1)
    disc = sm(0, 1, (R - d) / (0.0022 + 0.012 * low) + 0.5) * (1 - 0.42 * low**1.6)
    sun = ramp(np.clip((p.y - (sy - R * p.m / p.H)) / (2 * R * p.m / p.H), 0, 1), [(0, "#fff0cf"), (0.55, "#ffd79d"), (1, "#f8bd82")])
    p.mix(disc * 0.92, np.repeat(sun[:, None], p.W, 1))
    # the ground, rising a little to either side
    e = hz + 0.010 * p.m / p.H * p.line(1.1, 8, 2, 0.3) * sm(0.55, 1.1, np.abs(p.x - cx) * p.W / w)  # level where the masjid stands
    t = np.clip((p.y[:, None] - e[None]) / (1 - hz), 0, 1)
    g = ramp(t.ravel(), [(0, "#d58a57"), (0.10, "#bd6a40"), (0.5, "#7b3727"), (1, "#3f1a17")]).reshape(p.H, p.W, 3)
    sand = p.noise(5, 61, 5, 5.0)
    g *= (0.97 + 0.06 * sand)[..., None]
    p.mix(p.below(e, 2), g)
    a = p.art("sahel-set", w)
    fy = hz * p.H + 0.012 * p.m
    # its shadow comes towards us
    sh = np.exp(-(((p.x[None] * p.W - cx * p.W) / (w * 0.50)) ** 6)) * np.exp(-(((p.y[:, None] * p.H - fy) / (0.030 * p.m)) ** 2)) * (p.y[:, None] * p.H > fy - 0.01 * p.m)
    p.mix(sh * 0.55, "#5a2419")
    p.put(a, cx * p.W - w / 2, fy - a.shape[0], tint=("#5b231a", 0.62), light=0.9)
    return p.done(vignette=0.12)


def flakes(p, n, seed, a=1.0):
    r = np.random.default_rng(seed)
    for i in range(int(n * p.W * p.H / p.m / p.m)):
        b = r.random() ** 4
        p.dot(r.random() * p.W, r.random() * p.H, (0.0010 + 0.0046 * b) * p.m, a * (0.75 - 0.55 * b), (1, 1, 1))


def thalj(p):
    """Snow, and nothing else."""
    hz = p.pick(0.70, 0.67, 0.72)
    p.sky([(0, "#aebccd"), (hz * 0.5, "#cbd5df"), (hz * 0.88, "#e3e8ec"), (hz, "#eef0f0"), (1, "#eef0f0")])
    cx = p.pick(0.5, 0.5, 0.5)
    w = p.pick(0.46, 0.31, 0.39) * p.m
    for k, (h, c, s1) in enumerate([(0.13, "#cdd6df", 3), (0.075, "#d6dde4", 19)]):
        e = hz - h * p.m / p.H * (0.5 + 0.9 * np.abs(p.line(1.3 + k * 0.8, s1, 6, 0.48)))
        t = np.clip((p.y[:, None] - e[None]) / (h * p.m / p.H * 0.9), 0, 1)
        p.mix(p.below(e, 2) * (1 - t) ** 1.2 * 0.75, c)
    e = hz + 0.008 * p.m / p.H * p.line(1.0, 5, 2, 0.3)
    t = np.clip((p.y[:, None] - e[None]) / (1 - hz), 0, 1)
    g = ramp(t.ravel(), [(0, "#eceff1"), (0.25, "#f6f7f6"), (1, "#dfe6ec")]).reshape(p.H, p.W, 3)
    p.mix(p.below(e, 0.012 * p.m), g)
    a = p.art("ottoman-snow", w)
    fy = hz * p.H + 0.012 * p.m
    sh = np.exp(-(((p.x[None] * p.W - cx * p.W) / (w * 0.52)) ** 6)) * np.exp(-(((p.y[:, None] * p.H - fy) / (0.022 * p.m)) ** 2)) * (p.y[:, None] * p.H > fy - 0.004 * p.m)
    p.mix(sh * 0.40, "#b7c4d2")
    p.put(a, cx * p.W - w / 2, fy - a.shape[0], tint=("#dfe6ec", 0.24), light=1.08)
    flakes(p, 90, 7, 0.8)
    return p.done(0.0035)


def matar(p):
    """Rain over the islands."""
    hz = p.pick(0.70, 0.67, 0.72)
    p.sky([(0, "#1f2c2f"), (hz * 0.4, "#3f5152"), (hz * 0.75, "#7c8d88"), (hz, "#b3bfb6"), (1, "#b3bfb6")])
    c = p.noise(1.5, 91, 5, 2.2)
    p.im *= (0.86 + 0.30 * c * sm(hz, 0.1, p.y)[:, None])[..., None]
    for k, (h, col, s1, a) in enumerate([(0.24, "#71847f", 41, 0.6), (0.10, "#53665f", 53, 0.7)]):
        e = hz - h * p.m / p.H * (0.42 + 1.15 * np.abs(p.line(0.9 + k * 0.5, s1, 7, 0.46)))
        t = np.clip((p.y[:, None] - e[None]) / (h * p.m / p.H * 1.15), 0, 1)
        p.mix(p.below(e, 2) * (1 - t) ** 0.9 * a, col)
    n = int(hz * p.H)
    w = p.pick(0.46, 0.32, 0.40) * p.m
    a = p.art("nusantara-wet", w)
    p.glow(0.5, hz - 0.10 * p.m / p.H, 0.42, "#d9e0d6", 0.16, 2, 1.5, 0.6)
    p.put(a, p.W / 2 - w / 2, n - a.shape[0] + 0.006 * w, tint=("#5f716d", 0.52), light=0.95)
    d = np.arange(p.H - n)
    rip = p.noise(46, 31, 3, 9)[n:, :] - 0.5
    amp = 0.004 * p.m + 0.05 * d[:, None]
    yy = np.clip(n - 1 - d[:, None] * 0.9 + rip * amp * 2, 0, n - 1).astype(np.int32)
    wat = p.im[yy, np.arange(p.W)[None, :]]
    depth = (d / max(1, len(d)))[:, None, None]
    wat = gaussian_filter1d(wat, 0.0035 * p.m, axis=0)
    p.im[n:] = wat * (0.66 - 0.40 * depth) * np.array([0.93, 1.0, 0.98], np.float32)
    p.mix((np.exp(-((np.arange(p.H) - n) / (0.018 * p.m)) ** 2) * 0.30)[:, None] * np.ones((1, p.W), np.float32), "#a9b7b0")
    # the rain itself: long, faint and a little aslant
    r = np.random.default_rng(5)
    f = r.random((p.H // 2 + 2, p.W // 1 + 2)).astype(np.float32)
    f = np.clip(f - 0.9965, 0, 1) / 0.0035
    f = gaussian_filter1d(f, 0.020 * p.m, axis=0) * 0.030 * p.m
    f = np.repeat(f, 2, 0)[: p.H, : p.W]
    p.im += (gaussian_filter1d(f, max(0.35, 0.00022 * p.m), axis=1) * 0.016)[..., None]
    return p.done(vignette=0.18)


def fanus(p):
    """One lantern."""
    p.im = np.repeat(ramp(p.y, [(0, "#0d0a12"), (0.5, "#17101a"), (1, "#0a070d")])[:, None], p.W, 1).copy()
    cx = p.pick(0.5, 0.5, 0.70)
    cy = p.pick(0.565, 0.55, 0.53)
    h = p.pick(0.80, 0.50, 0.62) * p.m
    a = p.art("fanus", h * 0.5714)
    w = a.shape[1]
    g = a[..., :3] @ np.array([0.42, 0.50, 0.08], np.float32)
    amber = ramp(np.clip(g / np.maximum(a[..., 3], 1e-3), 0, 1).ravel() ** 0.5, [(0, "#0b0708"), (0.35, "#6b3a1c"), (0.62, "#c9843c"), (0.85, "#ffce86"), (1, "#fff2d6")]).reshape(g.shape + (3,)) * a[..., 3:]
    a[..., :3] = a[..., :3] * 0.14 + amber * 0.86
    wall = p.noise(3, 9, 3) * 0.14
    p.glow(cx, cy, 0.62, "#c8651f", 0.12, 1.25)
    p.glow(cx, cy, 0.24, "#ffae57", 0.17, 1.5)
    p.im *= (0.86 + wall)[..., None]
    top = cy * p.H - h * 0.5
    link = p.art("chain", w * 0.085)
    g = link[..., :3] @ np.array([0.42, 0.50, 0.08], np.float32)
    link[..., :3] = g[..., None] * np.array([1.0, 0.72, 0.42], np.float32)
    ys = top + h * 0.075
    lh = link.shape[0]
    while ys > -lh:
        ys -= lh * 0.93
        lit = 0.35 + 0.75 * np.exp(-((top - ys) / (0.42 * p.m)) ** 1.0) if ys < top else 1.1
        p.put(link, cx * p.W - link.shape[1] / 2, ys, light=min(1.1, lit))
    p.put(a, cx * p.W - w / 2, top, light=1.12)
    # the glass blooms a little
    g = np.zeros((p.H // 8 + 1, p.W // 8 + 1), np.float32)
    sm8 = np.clip(p.im[::8, ::8].max(2) - 0.35, 0, 1)
    g = gaussian_filter(sm8, 0.018 * p.m / 8)
    g = np.asarray(Image.fromarray(g).resize((p.W, p.H), Image.BICUBIC))
    p.im += g[..., None] * lin(hx("#ff9d45")) * 0.42
    return p.done(0.004, 0.10)


def badr(p):
    """The full moon."""
    hz = p.pick(0.745, 0.71, 0.75)
    p.sky([(0, "#0a1420"), (hz * 0.35, "#152a3d"), (hz * 0.72, "#3a5a6e"), (hz * 0.94, "#86a0a8"), (hz, "#a9bcbd"), (1, "#a9bcbd")])
    cx = p.pick(0.5, 0.5, 0.36)
    R = p.pick(0.185, 0.128, 0.165)
    cy = p.pick(0.47, 0.36, 0.38)
    p.stars(16, 0, 0.42, 31, 0.5)
    yy, xx = np.mgrid[0 : p.H, 0 : p.W].astype(np.float32)
    rr = np.hypot((xx - cx * p.W) / p.m, (yy - cy * p.H) / p.m) / R
    p.glow(cx, cy, R * 2.0, "#a9c6d2", 0.14, 1.5)
    p.glow(cx, cy, R * 1.18, "#e8e4d2", 0.07, 5)
    # its own seas, as the app's moon has them, kept soft
    face = p.moon(cx, cy, R)
    face = 0.73 + 0.85 * (face - 0.62) + 0.016 * (p.noise(9 / R, 135, 3) - 0.5)
    face = face * (1 - 0.13 * np.clip(rr, 0, 1) ** 5)
    p.mix(np.clip((1 - rr) * R * p.m / 1.6 + 0.5, 0, 1), face[..., None] * np.array([1.0, 0.965, 0.885], np.float32))
    for k, (h, c, s1, a) in enumerate([(0.10, "#6f8b95", 71, 0.55)]):
        e = hz - h * p.m / p.H * (0.45 + 1.0 * np.abs(p.line(0.9, s1, 6, 0.42)))
        t = np.clip((p.y[:, None] - e[None]) / (h * p.m / p.H), 0, 1)
        p.mix(p.below(e, 2) * (1 - t) * a, c)
    x, w = p.pick(0.5, 0.5, 0.66), p.pick(0.40, 0.28, 0.35) * p.m
    e = hz + 0.014 * p.m / p.H * p.line(0.9, 88, 2, 0.3) * sm(0.55, 1.1, np.abs(p.x - x) * p.W / w)  # level where the masjid stands
    t = np.clip((p.y[:, None] - e[None]) / (1 - hz), 0, 1)
    p.mix(p.below(e, 2), ramp(t.ravel(), [(0, "#5f7a82"), (0.10, "#41606c"), (0.5, "#1c3341"), (1, "#0a1520")]).reshape(p.H, p.W, 3))
    a = p.art("cairo-night", w)
    fy = (e[int(x * p.W)]) * p.H + 0.008 * p.m
    p.put(a, x * p.W - w / 2, fy - a.shape[0], tint=("#1c3442", 0.55), light=1.3)
    return p.done(vignette=0.14)


def dabab(p):
    """Morning mist."""
    p.sky([(0, "#c9bfc0"), (0.35, "#e2d2c8"), (0.62, "#f2e2d1"), (0.80, "#f7eadb"), (1, "#efe0d0")])
    p.glow(p.pick(0.2, 0.25, 0.3), p.pick(0.52, 0.5, 0.5), 0.55, "#fff1d8", 0.10, 1.6)
    foot = p.pick(0.755, 0.76, 0.86)
    w = p.pick(0.62, 0.42, 0.54) * p.m
    x = p.pick(0.5, 0.5, 0.64)
    for k, (h, c, s1, a) in enumerate([(0.30, "#cdbcb6", 171, 0.42), (0.17, "#bfaca8", 177, 0.42)]):
        e = foot - h * p.m / p.H * (0.55 + 1.1 * np.abs(p.line(0.8 + 0.4 * k, s1, 6, 0.44)))
        t = np.clip((p.y[:, None] - e[None]) / (h * p.m / p.H * 0.95), 0, 1)
        p.mix(p.below(e, 2) * (1 - t) ** 1.3 * a, c)
    a = p.art("maghreb-rise", w)
    # it comes up out of the mist: nothing of its foot is seen
    f = 1 - sm(0.42, 0.86, np.linspace(0, 1, a.shape[0], dtype=np.float32))
    p.put(a, x * p.W - w / 2, foot * p.H - a.shape[0], tint=("#e6d5c8", 0.50), light=1.05, fade=f)
    veil = p.noise(1.6, 181, 4, 3.0)
    band = np.exp(-(((p.y - (foot - 0.16 * p.m / p.H)) / (0.12 * p.m / p.H)) ** 2))[:, None]
    p.mix(band * sm(0.42, 0.72, veil) * 0.55, "#f7ebdd")
    return p.done(0.0035)


def layl(p):
    """The open night."""
    hz = p.pick(0.80, 0.78, 0.80)
    p.sky([(0, "#030a12"), (0.35, "#06182a"), (0.62, "#0c2c42"), (hz * 0.96, "#2a5561"), (hz, "#3f6b70"), (1, "#3f6b70")])
    p.stars(120, 0, hz * 0.96, 207, 0.62, 0.72)
    e = hz + 0.022 * p.m / p.H * p.line(0.8, 211, 2, 0.3)
    t = np.clip((p.y[:, None] - e[None]) / (1 - hz), 0, 1)
    p.mix(p.below(e, 2), ramp(t.ravel(), [(0, "#122c36"), (0.3, "#0b1d28"), (1, "#040b12")]).reshape(p.H, p.W, 3))
    w = p.pick(0.24, 0.17, 0.21) * p.m
    x = p.pick(0.5, 0.5, 0.68)
    a = p.art("najd-night", w)
    fy = e[int(x * p.W)] * p.H + 0.004 * p.m
    p.glow(x, fy / p.H - 0.03 * p.m / p.H, 0.15, "#ffb765", 0.05, 1.3, mask=1 - p.below(e, 2))
    p.put(a, x * p.W - w / 2, fy - a.shape[0], light=1.25)
    return p.done(vignette=0.10)


def cone(x, y, ax, ay, bx, by, ra, rb, pads=0.0):
    """how far from a finger: ra thick at its tip and rb at its root, a little fuller between the joints"""
    vx, vy = bx - ax, by - ay
    t = np.clip(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy), 0, 1)
    return np.hypot(x - ax - t * vx, y - ay - t * vy) - (ra + (rb - ra) * t + pads * np.cos(t * 6.28 * 2.6))


def oval(x, y, cx, cy, rx, ry, turn=0.0):
    c, n = np.cos(np.deg2rad(turn)), np.sin(np.deg2rad(turn))
    u, v = (x - cx) * c + (y - cy) * n, (y - cy) * c - (x - cx) * n
    k = np.hypot(u / rx, v / ry)
    return (k - 1) * min(rx, ry)


def join(a, b, k):
    """two shapes run together, as flesh does"""
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def moved(h, x, y):
    """what lies x to the right and y below each place, the edge going on as it is"""
    H, W = h.shape
    return h[np.clip(np.arange(H) + y, 0, H - 1)][:, np.clip(np.arange(W) + x, 0, W - 1)]


def seven(x, y):
    """The seven places, from above, facing up: how far each point is from the nearest (below 0 within), and how much of its
    weight rests there. x from the middle line; the whole is about 680 across and 1,250 long."""
    side = np.abs(x)
    # the outline of a hand laid flat, its fingers together
    palm = np.hypot(side - 227, y - 316) - 19
    for cx, cy, r in [(254, 311, 20), (282, 313, 20), (307, 322, 18)]:
        palm = join(palm, np.hypot(side - cx, y - cy) - r, 14)
    palm = join(palm, oval(side, y, 231, 380, 30, 44, 16), 28)
    palm = join(palm, oval(side, y, 299, 374, 28, 50, -14), 28)
    palm = join(palm, oval(side, y, 263, 402, 36, 32), 34)
    palm = join(palm, np.hypot(side - 266, y - 356) - 40, 20)
    hand = join(palm, cone(side, y, 184, 312, 208, 374, 12.5, 18, 0.6), 14)
    pads = []
    for x0, tip, base, r in [(225, 203, 332, 12.2), (254, 184, 328, 12.8), (283, 200, 330, 12.2), (311, 238, 340, 10.8)]:
        x1 = x0 + (x0 - 262) * 0.10
        hand = join(hand, cone(side, y, x1, tip, x0, base, r, r + 1.4, 0.6), 6)
        n = base - tip - 20
        # the tip rests hardest, then each joint's own pad, with the crease between them hardly touching
        for f, l, w in [(0.05, 0.17, 1.0), (0.44, 0.15, 0.72), (0.80, 0.14, 0.66)]:
            pads.append((x1 + (x0 - x1) * f, tip + n * f, r * 0.92, n * l, 0, w))
    pads += [(189, 324, 11, 19, -20, 0.9), (211, 372, 17, 30, -16, 0.95), (228, 384, 27, 36, 14, 1.0), (301, 378, 24, 44, -14, 1.0)]
    pads += [(266, 418, 40, 17, 0, 0.86), (229, 318, 15, 13, 0, 0.74), (255, 313, 15, 13, 0, 0.8), (281, 315, 15, 13, 0, 0.8), (306, 325, 14, 13, 0, 0.74)]
    weigh = np.zeros_like(side)
    for cx, cy, rx, ry, turn, w in pads:
        c, n = np.cos(np.deg2rad(turn)), np.sin(np.deg2rad(turn))
        u, v = (side - cx) * c + (y - cy) * n, (y - cy) * c - (side - cx) * n
        weigh = np.maximum(weigh, w * np.exp(-(((u / rx) ** 2 + (v / ry) ** 2) ** 1.5) * 0.7))
    hollow = np.exp(-((((side - 266) / 21) ** 2 + ((y - 352) / 20) ** 2) ** 1.2))
    hands = (0.50 + 0.50 * weigh) * (1 - 0.52 * hollow)
    # the three lines of the palm, where the sand was left standing
    t = (side - 214) / 100
    for line, wide, a in [(334 + 20 * t - 24 * t * t, 2.2, 0.15), (346 + 40 * t, 2.0, 0.11)]:
        hands *= 1 - a * np.exp(-(((y - line) / wide) ** 2)) * sm(-0.02, 0.12, t) * sm(1.0, 0.78, t)
    r = np.hypot(side - 214, y - 392)
    hands *= 1 - 0.16 * np.exp(-(((r - 48) / 2.3) ** 2)) * sm(338, 352, y) * sm(430, 404, y) * (side > 214)
    # the forehead, and the nose under it
    q = np.abs(x / 49) ** 2.5 + np.abs((y - 150) / 44) ** 2.5
    brow = (q ** (1 / 2.5) - 1) * 44
    nose = oval(x, y, 0, 252, 13, 18)
    knee = join(oval(side, y, 231, 758, 43, 50), oval(side, y, 229, 796, 34, 38), 22)
    foot = oval(side, y, 66, 1316, 43, 20, 9)
    foot = join(foot, np.hypot(side - 43, y - 1309) - 25, 24)
    foot = join(foot, np.hypot(side - 112, y - 1327) - 15, 24)
    for cx, cy, rx, ry in [(38, 1238, 19, 24), (72, 1240, 12.4, 15.5), (97, 1250, 11.6, 14), (119, 1264, 10.8, 12.6), (138, 1281, 10, 11.4)]:
        foot = join(foot, oval(side, y, cx, cy, rx, ry, (cx - 38) * 0.18), 3)
    d = np.minimum.reduce([hand, brow, nose, knee, foot])
    return d, np.where(y > 1100, 0.78, np.where((y < 480) & (side > 140), hands * 1.08, np.where(y < 230, 0.94, 1.0)))


def sujud(p):
    """The seven places of sujūd, left in the sand (al-Bukhārī 812)."""
    span = p.pick(1.12, 0.78, 0.78) * p.m  # forehead to toes
    k = span / 1250
    cx, top = p.pick(0.5, 0.5, 0.665) * p.W, p.pick(0.345, 0.125, 0.125) * p.H
    X = (np.arange(p.W, dtype=np.float32)[None] - cx) / k
    Y = (np.arange(p.H, dtype=np.float32)[:, None] - top) / k + 105
    q = p.m / k
    wob = lambda cells, seed, a, o=3: (p.noise(q / cells, seed, o) - 0.5) * a
    # no mark is ruled, and an edge of sand crumbles
    # (the toes are small: there it crumbles less, or they would be lost)
    firm = 1 - 0.72 * sm(1150, 1200, Y)
    x = X + (wob(60, 501, 10) + wob(13, 502, 3.4) + wob(3.2, 505, 1.9, 2)) * firm
    y = Y + (wob(60, 503, 10) + wob(13, 504, 3.4) + wob(3.2, 506, 1.9, 2)) * firm
    d, press = seven(x, y)
    del x, y
    near = np.exp(-np.clip(d, 0, None) / 46)
    # wind-smoothed ground: slow swells, and the faintest ripples, which stop short of where someone knelt
    az, el = np.deg2rad(p.pick(218, 214, 206)), np.deg2rad(22)
    lx, ly = np.cos(az), np.sin(az)
    way = X * np.cos(az + 0.5) + Y * np.sin(az + 0.5) + wob(210, 521, 230) + wob(60, 522, 34)
    ripple = np.sin(way * 6.2832 / 41)
    ripple = (ripple + 0.28 * np.sin(way * 12.5664 / 41 + 0.9)) * 0.40 * sm(0.38, 0.70, p.noise(q / 330, 523, 2)) * (1 - near) ** 2
    ground = wob(520, 511, 26) + wob(150, 512, 4) + ripple
    del way, ripple
    floor = 13.5 * (1 - np.exp(-np.clip(np.logaddexp(0, -d / 1.5) * 1.5, 0, 60) / 6.0)) * press
    floor *= 0.90 + 0.20 * p.noise(q / 70, 515, 2)
    # what was pushed aside stands round it, broken
    lump = p.noise(q / 9, 516, 3)
    rim = 3.0 * np.exp(-(((d - 6.5) / 6.5) ** 2)) * sm(0.30, 0.72, lump) * 1.5 * (0.45 + 0.55 * firm)
    h = ground + gaussian_filter(rim - floor, 1.5 * k)
    # grains, coarser where the sand was broken
    broken = np.exp(-((d / 10) ** 2))
    h += (p.noise(q / 2.0, 513, 2) - 0.5) * (0.34 + 0.55 * broken) + (p.noise(q / 5.5, 514, 2) - 0.5) * (0.42 + 1.5 * broken)
    r = np.random.default_rng(77)
    crumbs = np.zeros_like(h)
    for _ in range(int(2600 * p.W * p.H / p.m / p.m)):
        i, j = int(r.random() * p.H), int(r.random() * p.W)
        if r.random() > 0.003 + 0.25 * near[i, j] ** 5:
            continue
        a = (0.6 + 1.5 * r.random() ** 3) * k
        n = int(a) + 2
        i0, i1, j0, j1 = max(0, i - n), min(p.H, i + n + 1), max(0, j - n), min(p.W, j + n + 1)
        yy, xx = np.mgrid[i0:i1, j0:j1]
        bump = np.sqrt(np.clip(1 - ((yy - i) ** 2 + ((xx - j) * (0.65 + 0.7 * r.random()) + (yy - i) * (r.random() - 0.5)) ** 2) / (a * a), 0, None)) * a / k * 0.42
        crumbs[i0:i1, j0:j1] = np.maximum(crumbs[i0:i1, j0:j1], bump)
    h += crumbs
    del crumbs, lump, rim, floor
    # the light is low, from the upper left
    gy, gx = np.gradient(h, 1 / k)
    lam = np.clip((-gx * lx * np.cos(el) - gy * ly * np.cos(el) + np.sin(el)) / np.sqrt(1 + gx * gx + gy * gy), 0, None) / np.sin(el)
    del gx, gy
    # what stands between a place and the light: near things throw a hard shadow, far ones a soft one
    steep = np.full_like(h, -9)
    r = 0.7
    while r < 44:
        steep = np.maximum(steep, (moved(h, int(round(lx * r * k)), int(round(ly * r * k))) - h) / r)
        r *= 1.17
    lit = sm(np.tan(el) + 0.085, np.tan(el) - 0.085, steep)
    del steep
    # how much of the sky a place sees, and the warm light its lit side gives back
    small = max(1, int(round(4 * k)))
    lo = h[::small, ::small]
    up = lambda a: np.asarray(Image.fromarray(a.astype(np.float32)).resize((p.W, p.H), Image.BICUBIC))
    open_ = up(np.clip(1 - 0.075 * np.clip(gaussian_filter(lo, 9 * k / small) - lo, 0, None) - 0.045 * np.clip(gaussian_filter(lo, 26 * k / small) - lo, 0, None), 0.30, 1))
    edge = np.clip(lam - 0.92, 0, None) ** 1.15 * lit
    back = up(gaussian_filter((edge * (d < 2))[::small, ::small], 11 * k / small))
    fall = 0.07 + 0.93 * np.exp(-(p.dist(cx / p.W, (top + 330 * k) / p.H, p.pick(0.66, 0.64, 0.74), p.pick(1.0, 0.72, 0.74)) ** 2))
    # sand is not one colour: each grain has its own, and here and there one of quartz
    tone = 1 + (p.noise(q / 1.5, 531, 2) - 0.5) * 0.42 + (p.noise(q / 70, 532, 3) - 0.5) * 0.22
    sky = ramp(p.y, [(0, "#0b1128"), (0.5, "#141d3e"), (1, "#090e22")])[:, None]
    flat = np.minimum(lam, 1) ** 1.4 * lit * fall
    p.im = sky * (open_ * tone)[..., None]
    p.im = p.im + (flat * tone)[..., None] * lin(hx("#959bb8")) * 0.088
    p.im += (edge * fall * tone)[..., None] * lin(hx("#ffc588")) * 0.56 + (back * open_ * fall * tone)[..., None] * lin(hx("#e59a5c")) * 0.10
    return p.done(0.0045, 0.16)


# where the camera stood for the earth (SHOT.limb in tools/promo/world/journey.js): 3.1 radii out, looking past its edge
LIMB = {"phone": 118, "tablet": 118, "desk": 108}


def ard(p):
    """The earth, asleep."""
    im = Image.open(os.path.join(RAW, "limb-%s.png" % p.form)).convert("RGB").resize((p.W, p.H), Image.LANCZOS)
    c = lin(np.asarray(im).astype(np.float32) / 255)
    a, b = np.deg2rad(24), np.deg2rad(45)
    eye = 3.1 * np.array([np.cos(a) * np.sin(b), np.sin(a), np.cos(a) * np.cos(b)])
    f = np.array([0, LIMB[p.form] / 100, 0]) - eye
    f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0])
    r /= np.linalg.norm(r)
    u = np.cross(r, f)
    tx = 18 / 34 * (1 if p.W > p.H else p.W / p.H)
    ty = tx * p.H / p.W
    X, Y = (p.x[None] * 2 - 1) * tx, (1 - 2 * p.y[:, None]) * ty
    d = f[None, None] + X[..., None] * r + Y[..., None] * u
    cos = -(d @ eye) / np.linalg.norm(d, axis=2) / 3.1
    off = np.rad2deg(np.arccos(np.clip(cos, -1, 1)) - np.arcsin(1 / 3.1))
    # beyond the thin air the film's thick stars give way to a few
    p.im = np.repeat(ramp(p.y, [(0, "#04060c"), (0.6, "#060a14"), (1, "#060a14")])[:, None], p.W, 1).copy()
    p.stars(80, 0, 0.75, 301, 0.55, 0.7)
    p.mix(np.exp(-np.clip(off, 0, None) / 0.55) * (off < 6), c)
    return p.done(0.003)


ALL = [fajr, hilal, badr, layl, dabab, sahel, thalj, matar, fanus, ard, sujud]
if __name__ == "__main__":
    q = argparse.ArgumentParser()
    q.add_argument("names", nargs="*")
    q.add_argument("--form", default="phone,tablet,desk")
    q.add_argument("--scale", type=float, default=1)
    q.add_argument("--clean", action="store_true")
    q.add_argument("--out", default=os.path.join(ROOT, "build", "wall", "out"))
    o = q.parse_args()
    Page.clean = o.clean
    os.makedirs(o.out, exist_ok=True)
    for f in ALL:
        if o.names and f.__name__ not in o.names:
            continue
        for form in o.form.split(","):
            f(Page(form, o.scale)).save(os.path.join(o.out, f"{f.__name__}-{form}.png"), compress_level=1)
            print(f.__name__, form, flush=True)
