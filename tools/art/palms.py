"""Packs the palms (tools/art/render.js trees) for Today: one sheet for each light, with every part cut close, and prints
where each tree stands beside the masjid for web/js/sky.js (PALMS). Also draws the thin veil of sand the wind carries.
   python tools/art/palms.py <folder of PNGs>  ->  web/img/today/palms-<light>.webp, veil.webp"""
import json
import math
import os
import sys
import numpy as np
from PIL import Image

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web', 'img', 'today')
LIGHTS, PARTS = sys.argv[2:] or ['night', 'blue', 'rise', 'noon', 'set', 'wet', 'wetn', 'snow', 'snown'], [(k, p) for k in range(3) for p in ('back', 'front')]
UNIT, FOOT, KEEP = 66.4, (2.5, 7.4), 0.86  # as rendered: pixels to the metre and where the foot is; then how much is kept
im = {(k, p, l): Image.open(f'{SRC}/palm{k}-{p}-{l}.png').convert('RGBA') for k, p in PARTS for l in LIGHTS}
box, at, x, y, row, W = {}, {}, 0, 0, 0, 1280
for k, p in PARTS:
    bs = [im[k, p, l].getchannel('A').point(lambda v: 255 * (v > 6)).getbbox() for l in LIGHTS]
    b = (min(q[0] for q in bs) - 2, min(q[1] for q in bs) - 2, max(q[2] for q in bs) + 2, max(q[3] for q in bs) + 2)
    w, h = round((b[2] - b[0]) * KEEP), round((b[3] - b[1]) * KEEP)
    if x + w > W:
        x, y, row = 0, y + row + 2, 0
    box[k, p], at[k, p] = b, (x, y, w, h)
    x, row = x + w + 2, max(row, h)
H = y + row
for l in LIGHTS:
    s = Image.new('RGBA', (W, H))
    for q in PARTS:
        s.paste(im[(*q, l)].crop(box[q]).resize(at[q][2:], Image.LANCZOS), at[q][:2])
    f = f'{OUT}/palms-{l}.webp'
    s.save(f, quality=74, alpha_quality=80, method=6)
    print(os.path.basename(f), os.path.getsize(f) // 1024, 'KB', file=sys.stderr)

# the masjid's own camera (sky.html), so that each foot is where the ground is
MX = 1.2
eye = np.array([MX - 15.5, 1.9, 57.0])
f = np.array([MX - 0.75, 1.9, -2.0]) - eye
f /= np.linalg.norm(f)
s = np.cross(f, [0, 1, 0])
s /= np.linalg.norm(s)
def see(p):
    v = np.array(p, float) - eye
    d = v @ f
    return (v @ s) / (d * 0.1430), v[1] / (d * 0.1430) - 0.730, 1 / (d * 0.1430)
ASPECT = 1000 / 1038
# x, depth, which palm, its size, and whether it is turned about
TREES = [(-28.6, -34, 0, 0.9, 1), (-31.6, -37, 2, 0.86, 0), (-24.6, -56, 1, 1, 0), (-9.1, 2, 2, 1.0, 0), (-11.6, 2, 1, 0.9, 1), (10.9, 2, 2, 1.0, 1), (-6.35, 4.5, 0, 0.97, 0), (-4.55, 4.5, 1, 0.98, 0), (8.9, 4.5, 1, 1.1, 1)]
out = []
for tx, z, k, size, turned in TREES:
    u, v, m = see((tx, -0.1, z))
    parts = []
    for p in ('back', 'front'):
        b, a = box[k, p], at[k, p]
        # the part's edges in metres from the foot, then in hundredths of the masjid's box
        l, t = b[0] / UNIT - FOOT[0], FOOT[1] - b[1] / UNIT
        w, h = (b[2] - b[0]) / UNIT, (b[3] - b[1]) / UNIT
        k1 = m * size * 50
        parts.append([round(q, 2) for q in (l * k1 / ASPECT, -t * k1, w * k1 / ASPECT, h * k1)] + [round(q, 4) for q in (a[0] / a[2], a[1] / a[3], W / a[2], H / a[3])])
    out.append([round((u / ASPECT + 1) * 50, 2), round((1 - v) * 50, 2), turned, 1 if z == 4.5 else 0, parts])
print(json.dumps(out).replace(' ', ''))

# the veil: long streaks of blown sand that meet their own end
n, h, rng = 1400, 110, np.random.default_rng(4)
a = np.zeros((h, n))
for i in range(520):
    cx, cy, lx, ly = rng.uniform(0, n), rng.beta(2.4, 1.5) * h, rng.uniform(40, 210), rng.uniform(0.7, 3.2)
    dx = (np.arange(n) - cx + n / 2) % n - n / 2
    # each is thick at its head and trails away behind
    prof = np.where(dx > 0, np.exp(-((dx / (lx * 0.3)) ** 2)), np.exp(-((dx / lx) ** 2)))
    a += rng.uniform(0.1, 0.4) * np.exp(-(((np.arange(h) - cy) / ly) ** 2))[:, None] * prof[None, :]
a = (1 - np.exp(-a)) * np.clip(np.minimum(np.arange(h) / 30, (h - np.arange(h)) / 22), 0, 1)[:, None]
v = np.zeros((h, n, 4), np.uint8)
v[..., :3] = (255, 236, 204)
v[..., 3] = np.round(a * 255)
Image.fromarray(v).save(f'{OUT}/veil.webp', quality=50, alpha_quality=60, method=6)
print('veil', os.path.getsize(f'{OUT}/veil.webp') // 1024, 'KB', file=sys.stderr)
