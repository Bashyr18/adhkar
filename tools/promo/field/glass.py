"""Joins the plain and the app's own chart, for the stills of The Field: the rise as it squares off into the phone, and the fall as
one square opens.   python -I tools/promo/field/glass.py build/field   (needs chart.png, chart.json and s/inside-0.png and s/fall-0.png)"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

D = sys.argv[1]
W, H = 1920, 1080
C = json.load(open(os.path.join(D, 'chart.json')))
UI = Image.open(os.path.join(D, 'chart.png')).convert('RGB')
x0, y0, cw = C['first'][1:4]
x1, y1 = C['last'][1:3]
px, py = (x1 - x0) / 17, (y1 - y0) / 6
mx, my = (x0 + x1 + cw) / 2, (y0 + y1 + cw) / 2          # the middle of the chart on the phone


def arr(im):
    return np.asarray(im, np.float32) / 255


GRAIN = np.random.default_rng(3).normal(0, 1, (H, W, 1)).astype(np.float32)


def pic(a):
    # a little grain, as film has: it also keeps soft shades from breaking into steps
    return Image.fromarray((np.clip(a + GRAIN * .0045, 0, 1) * 255 + .5).astype(np.uint8))


def lin(a):
    return a ** 2.2


def out(a):
    return np.clip(a, 0, None) ** (1 / 2.2)


def ui(scale, cx, cy):
    """the phone's screen, scale pixels to one of its own, with (cx, cy) of it at the middle of the picture"""
    k = UI.width / C['w']
    box = [(cx - W / 2 / scale) * k, (cy - H / 2 / scale) * k, (cx + W / 2 / scale) * k, (cy + H / 2 / scale) * k]
    return UI.transform((W, H), Image.EXTENT, box, Image.BICUBIC)


def rounded(rects, r, grow=0, blur=0):
    m = Image.new('L', (W * 2, H * 2))
    d = ImageDraw.Draw(m)
    for a, b, w in rects:
        d.rounded_rectangle([2 * (a - grow), 2 * (b - grow), 2 * (a + w + grow), 2 * (b + w + grow)], 2 * (r + grow), fill=255)
    m = m.resize((W, H), Image.LANCZOS)
    return arr(m.filter(ImageFilter.GaussianBlur(blur)) if blur else m)[..., None]


def rise(at=(-104, 176, 262), to=(-22, 0, -8), lens=27):
    """the plain standing in the phone: the glass is the ground, seen through the same camera (SHOT.inside in world/field.js)"""
    land = lin(arr(Image.open(os.path.join(D, 's/inside-0.png')).convert('RGB').resize((W, H))))
    at, to = np.array(at, float), np.array(to, float)
    f = (to - at) / np.linalg.norm(to - at)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    y, x = np.mgrid[0:H, 0:W].astype(np.float64)
    tx = 18 / lens
    ray = f + ((x + .5) / W * 2 - 1)[..., None] * tx * r - ((y + .5) / H * 2 - 1)[..., None] * tx * H / W * u
    t = (.42 - at[1]) / ray[..., 1]
    t = np.where(t > 0, t, 1e5)
    gx, gz = at[0] + ray[..., 0] * t, at[2] + ray[..., 2] * t
    cx, cy = mx + gx / 24 * px, my + gz / 24 * py          # the same place on the phone's own screen
    k = UI.width / C['w']
    big = arr(UI)
    ix, iy = np.clip(cx * k - .5, 0, UI.width - 1.01), np.clip(cy * k - .5, 0, UI.height - 1.01)
    a0, b0 = ix.astype(int), iy.astype(int)
    fa, fb = (ix - a0)[..., None], (iy - b0)[..., None]
    scr = lin((big[b0, a0] * (1 - fa) + big[b0, a0 + 1] * fa) * (1 - fb) + (big[b0 + 1, a0] * (1 - fa) + big[b0 + 1, a0 + 1] * fa) * fb)

    def box(hw, hh, rad, ox, oy):
        qx, qy = np.abs(cx - ox) - hw + rad, np.abs(cy - oy) - hh + rad
        return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - rad

    w1 = np.abs(np.gradient(cx, axis=1)) + np.abs(np.gradient(cy, axis=0)) + 1e-4
    cover = lambda d: np.clip(.5 - d / w1, 0, 1)[..., None]
    i, j = np.clip(np.floor((cx - x0 + (px - cw) / 2) / px), 0, 17), np.clip(np.floor((cy - y0 + (py - cw) / 2) / py), 0, 6)
    cell = box(cw / 2 + .9, cw / 2 + .9, 3, x0 + i * px + cw / 2, y0 + j * py + cw / 2)
    field = box(9 * px, 3.5 * py, 2, mx, my)
    m = cover(cell)
    near = np.exp(-np.clip(field, 0, None) / 9)[..., None]
    # between the squares there is water, darkening into the glass; outside them the app, with the light of the plain on it
    gap = cover(field) * (1 - m)
    body = scr * (1 - gap) + gap * (land * .75 + scr * .25)
    glow = lin(arr(pic(out(land * cover(field))).filter(ImageFilter.GaussianBlur(34))))
    a = m * land * 1.25 + (1 - m) * (body + glow * .22 * near + glow * .06)
    # the phone's edge: glass, then metal; then the table, out of focus
    d = box(C['w'] / 2 + 3, C['h'] / 2 + 3, 46, C['w'] / 2, C['h'] / 2)
    inside = cover(d)
    rimd = np.clip(d / 7, 0, 1)
    metal = (.03 + .5 * np.exp(-((rimd - .55) / .16) ** 2))[..., None] * np.array([1., .88, .70])
    table = np.array([.105, .066, .040]) * (.42 + .75 * np.exp(-((x - 330) / 620) ** 2 - ((y - 40) / 460) ** 2))[..., None]
    table = table * (1 - .72 * np.exp(-np.clip(d - 7, 0, None) / 26))[..., None]
    a = inside * a + (1 - inside) * np.where((d < 7)[..., None], metal, table)
    # one low light along the glass
    a = a + inside * (.022 * np.exp(-((cx + cy * .4 - 330) / 46) ** 2))[..., None] * np.array([1., .92, .8])
    # what is nearer or farther than the middle of the plain is soft, as it is through a real lens
    far = np.abs(np.log(t / np.linalg.norm(at - to)))[..., None]
    img = pic(out(a))
    for q, lo in ((3, .20), (7, .34), (13, .50)):
        s = np.clip((far - lo) / .12, 0, 1)
        img = pic(arr(img) * (1 - s) + arr(pic(out(a)).filter(ImageFilter.GaussianBlur(q))) * s)
    return img


def fall(week=11, day=3, hole=800):
    s = hole / cw                                          # the square under the thumb, opened
    cx, cy = x0 + week * px + cw / 2, y0 + day * py + cw / 2
    land = lin(arr(Image.open(os.path.join(D, 's/fall-0.png')).convert('RGB').resize((W, H))))
    scr = Image.new('RGB', (W, H), (14, 17, 25))
    d = ImageDraw.Draw(scr)
    tone = [(27, 33, 46), (84, 76, 67), (138, 117, 86), (217, 178, 111), (241, 213, 158)]
    for i in range(18):
        for j in range(7):
            a, b = W / 2 + (x0 + i * px - cx) * s, H / 2 + (y0 + j * py - cy) * s
            if -cw * s < a < W and -cw * s < b < H and (i, j) != (week, day):
                d.rounded_rectangle([a, b, a + cw * s, b + cw * s], 3 * s, fill=tone[C['levels'][i * 7 + j]])
    a = lin(arr(scr.filter(ImageFilter.GaussianBlur(9))))
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    rad = 3 * s
    q = [np.abs(x - W / 2) - hole / 2 + rad, np.abs(y - H / 2) - hole / 2 + rad]
    r = (np.hypot(np.maximum(q[0], 0), np.maximum(q[1], 0)) + np.minimum(np.maximum(*q), 0) - rad)[..., None]
    side = np.clip((x - (W / 2 - hole / 2)) / hole, 0, 1)[..., None]
    o_ = np.clip(r, 0, None)
    a = a * (.26 + .95 * np.exp(-o_ / 150)) + np.array([1., .62, .30]) * (.17 * np.exp(-o_ / 16) + .05 * np.exp(-o_ / 90))
    m = np.clip(.5 - r, 0, 1)
    # the glass has a thickness: its cut edge carries the light round
    rim = np.clip((r + 9) / 1.5, 0, 1) * m
    deep = np.exp(np.clip(r + 9, None, 0) / 26)              # and throws a little shade on what lies below
    a = a * (1 - m) + m * land * 1.12 * (1 - .55 * deep)
    lit = .22 + .78 * np.clip(1.15 * (1 - np.abs(y - H * .36) / 560), 0, 1)[..., None]
    a = a * (1 - rim) + rim * np.array([1., .74, .42]) * lit * .9
    glow = lin(arr(pic(out(land * m)).filter(ImageFilter.GaussianBlur(60))))
    return pic(out(a + glow * .20 * (1 - m)))


rise().save(os.path.join(D, 'still-rise.png'))
fall().save(os.path.join(D, 'still-fall.png'))
