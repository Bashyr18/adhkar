"""Packs the trees (tools/art/render.js trees, groves) for Today: one sheet for each light, with every part cut close, and
prints how they stand about the masjid for A.GROVES in web/js/land.js. Also draws the thin veil of sand the wind carries.
   python tools/art/palms.py <folder of PNGs>  ->  web/img/today/palms-<light>.webp, veil.webp
   python tools/art/palms.py <folder of PNGs> <grove>  ->  web/img/today/<grove>-<light>.webp, the trees of another land"""
import json
import math
import os
import random
import sys
import numpy as np
from PIL import Image

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web', 'img', 'today')
GROVE = sys.argv[2] if len(sys.argv) > 2 else ''
DATE = GROVE in ('', 'sahel')  # the date palms of the first sheet, standing in two ways
LIGHTS, PARTS = ['night', 'blue', 'rise', 'noon', 'set', 'wet', 'wetn', 'snow', 'snown'], []
UNIT, FOOT, KEEP = 66.4, (2.5 if DATE else 3.3, 7.4), 0.86 if DATE else 0.78  # as rendered: pixels to the metre and where the foot is; then how much is kept
for k in range(6):  # three trees, a bush, a tuft, and what some lands have besides; fruit is a part by itself
    PARTS += [(k, p) for p in ('back', 'front', 'fruit') if os.path.exists(f'{SRC}/{'palm' if DATE else GROVE}{k}-{p}-noon.png')]
LAY = 'LAY' in os.environ or GROVE == 'sahel'  # only the places are wanted, not the pictures
im = {(k, p, l): Image.open(f'{SRC}/{'palm' if DATE else GROVE}{k}-{p}-{l}.png').convert('RGBA') for k, p in PARTS for l in (['noon'] if LAY else LIGHTS)}
box, size = {}, {}
for k, p in PARTS:
    bs = [im[k, p, l].getchannel('A').point(lambda v: 255 * (v > 6)).getbbox() for l in (['noon'] if LAY else LIGHTS)]
    bs = [q for q in bs if q] or [(FOOT[0] * UNIT, FOOT[1] * UNIT - 2, FOOT[0] * UNIT + 2, FOOT[1] * UNIT)]
    b = [round(v) for v in (min(q[0] for q in bs) - 2, min(q[1] for q in bs) - 2, max(q[2] for q in bs) + 2, max(q[3] for q in bs) + 2)]
    box[k, p], size[k, p] = b, (round((b[2] - b[0]) * KEEP), round((b[3] - b[1]) * KEEP))


def pack(W):
    """each part goes as high as it will, the tallest first"""
    top, at = [0] * W, {}
    for q in sorted(PARTS, key=lambda q: -size[q][1]):
        w, h = size[q][0] + 2, size[q][1] + 2
        x = min(range(W - w + 1), key=lambda i: (max(top[i : i + w]), i))
        y = max(top[x : x + w])
        at[q] = (x, y, w - 2, h - 2)
        top[x : x + w] = [y + h] * w
    return max(top), at


W, (H, at) = min(((w, pack(w)) for w in range(900, 1500, 40)), key=lambda q: q[0] * q[1][0])
if not LAY:
    for l in LIGHTS:
        s = Image.new('RGBA', (W, H))
        for q in PARTS:
            s.paste(im[(*q, l)].crop(box[q]).resize(at[q][2:], Image.LANCZOS), at[q][:2])
        f = f'{OUT}/{GROVE or "palms"}-{l}.webp'
        # the coats of rain and snow are laid over the tree itself, and may be softer than it
        coat = l[:3] in ('wet', 'sno')
        if coat:
            s = s.resize((round(W * 0.66), round(H * 0.66)), Image.LANCZOS)
        s.save(f, quality=56 if coat else 62, alpha_quality=40 if coat else 50, method=6)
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
rnd = random.Random({'': 3, 'sahel': 5, 'sakura': 89, 'maghreb': 8, 'ottoman': 144, 'south': 13, 'coco': 21, 'cool': 34, 'khorasan': 55}[GROVE])
BUSH, TUFT = 3, 4
stand = []  # hundredths across and down the masjid's box, turned about, how it is drawn, which kind, its scale


def put(x, z, k, size=1.0, turned=None, across=False):
    """a tree at x metres, or with across at x hundredths of the masjid's box, and z metres before the masjid's face"""
    if across:
        g = 0.0
        for _ in range(12):
            g += (x - (see((g, -0.1, z))[0] / ASPECT + 1) * 50) * (see((0, 0, z))[2] ** -1) * ASPECT / 50
        x = g
    u, v, m = see((x, -0.1, z))
    turned = rnd.random() > 0.5 if turned is None else turned
    # drawn before the walls, or behind them; far off they are one still picture
    how = 1 if z == 4.5 else 2 if z < -22 else 0
    stand.append([round((u / ASPECT + 1) * 50, 1), round((1 - v) * 50, 2), int(turned), how, k, round(m * size * 50, 2)])


def group(x, z, trees, wide=1.0, deep=7, low=2):
    """A stand of trees about a place (in hundredths across): the great ones in its midst, the lesser at its edges, crowns
    touching, and bushes at their feet. trees: which kinds, the chief first."""
    n = len(trees)
    for i, k in enumerate(trees):
        side = (-1) ** i * ((i + 1) // 2) / max(1, n / 2)
        put(x + side * wide * 15 + rnd.uniform(-1.6, 1.6), z - rnd.uniform(0, deep), k, 1.06 - 0.3 * abs(side) + rnd.uniform(-0.07, 0.07), None, True)
    for i in range(low):
        put(x + rnd.uniform(-1, 1) * wide * 13, z + rnd.uniform(0.5, 3), BUSH, rnd.uniform(0.8, 1.35), None, True)


def line(z, kinds, full, size=1.0):
    """the trees along the far plain, thick in places and open in others. full: how much of it is wooded"""
    x, a, b = -300.0, rnd.uniform(0, 7), rnd.uniform(0, 7)
    while x < 290:
        x += rnd.uniform(1.0, 3.4) * 280 / -z
        if 0.5 + 0.3 * math.sin(x * 0.045 + a) + 0.3 * math.sin(x * 0.017 + b) < 1 - full:
            continue
        put(x, z * rnd.uniform(0.9, 1.12), rnd.choice(kinds), size * rnd.uniform(0.6, 1.08), None, True)


def tufts(n, a, b, z0, z1, bush=0.25):
    for _ in range(n):
        put(rnd.uniform(a, b), rnd.uniform(z0, z1), BUSH if rnd.random() < bush else TUFT, rnd.uniform(0.75, 1.3), None, True)


# The five or six beside the masjid keep their places: their shadows lie on its ground (tools/art/shape.py)
if DATE or GROVE == 'coco':
    NEAR = [(-9.1, 2, 2, 1.0, 0), (-11.6, 2, 1, 0.9, 1), (10.9, 2, 2, 1.0, 1), (-6.35, 4.5, 0, 0.97, 0), (-4.55, 4.5, 1, 0.98, 0), (8.9, 4.5, 1, 1.1, 1)]
elif GROVE == 'maghreb':
    NEAR = [(-9.2, 1, 2, 0.98, 0), (-12.6, 2, 1, 1.0, 1), (12.4, 1, 1, 1.05, 0), (-7.6, 4.5, 0, 0.84, 0), (9.0, 4.5, 0, 0.9, 0), (10.4, 1, 2, 0.98, 1)]
elif GROVE == 'ottoman':
    NEAR = [(-9.2, 1, 0, 1.0, 0), (-12.6, 2, 1, 0.94, 1), (12.4, 1, 1, 0.86, 0), (-7.6, 4.5, 2, 0.78, 0), (9.0, 4.5, 2, 0.8, 0), (10.4, 1, 0, 0.98, 1)]
elif GROVE == 'sakura':
    NEAR = [(-10.6, 1, 1, 1.0, 0), (-13.6, 2, 0, 0.92, 1), (12.9, 1, 2, 0.98, 1), (-8.3, 4.5, 0, 0.66, 0), (9.3, 4.5, 1, 0.7, 1)]
elif GROVE == 'khorasan':
    NEAR = [(-10.6, 1, 0, 0.86, 0), (-13.6, 2, 1, 0.92, 1), (12.9, 1, 2, 0.98, 1), (-8.3, 4.5, 1, 0.74, 0), (9.3, 4.5, 1, 0.78, 1)]
else:
    b, s2, t3 = {'south': (0, 1, 2), 'cool': (0, 2, 1)}[GROVE]
    NEAR = [(-10.6, 1, b, 1.0, 0), (-13.6, 2, t3, 0.92, 1), (12.9, 1, s2, 0.98, 1), (-8.3, 4.5, t3, 0.8, 0), (9.3, 4.5, t3, 0.78, 1)]
for t in NEAR:
    put(*t)

# Each land is planted as it is there. The ground from 72 to 50 to the left stays open: one's own tree stands in it (AT in grove.js)
if GROVE == '':
    # an oasis: palms of every age close together, offshoots about their feet, and bare sand between
    line(-300, [0, 1, 2], 0.25)
    group(-113, -30, [2, 0, 1, 2], 1.15, 14, 2)
    group(-82, -52, [2, 1, 0], 0.55, 10, 1)
    put(-13.6, -9, 0, 1.0, 0), put(-8.4, -11, 0, 0.98, 1)
    put(-10.3, 3.4, BUSH, 1.1), put(-12.9, 3.2, BUSH, 0.8), put(-8.1, 3, BUSH, 0.75), put(11.9, 3, BUSH, 1)
    group(-176, -18, [0, 2, 1], 1.3, 14, 1), group(-238, -26, [2, 0, 1], 1, 10, 1), group(142, -18, [2, 1, 0], 1.1, 14, 1), group(206, -26, [0, 2, 1], 1.1, 10, 1)
    tufts(8, -135, 0, -14, 6, 0), tufts(6, -260, -135, -14, 6, 0.1), tufts(4, 112, 240, -12, 5, 0.1)
elif GROVE == 'coco':
    # by the shore: palms leaning out of low green growth, thick along the plain
    line(-260, [0, 1, 2], 0.43)
    group(-112, -30, [2, 0, 1, 2], 1.2, 12, 3)
    group(-80, -48, [0, 2, 1], 0.7, 10, 2)
    put(-14, -9, 0, 0.98, 0)
    for x, z, k, c in [(-9.9, 3.2, 1.1, BUSH), (-12.8, 3.2, 0.95, 5), (-14.4, 0, 1.2, BUSH), (-13.8, 1, 1.15, 5), (-10.6, 0, 1.05, 5), (-7.4, 3.2, 0.8, BUSH), (11.8, 3, 1, 5), (13.6, 1, 1.2, BUSH)]:
        put(x, z, c, k)
    for x in (-119, -103):
        put(x, -26, 5, rnd.uniform(1, 1.3), None, True)
    group(-176, -18, [2, 1, 0], 1.3, 12, 2), group(-238, -26, [0, 2, 1], 1, 10, 2), group(142, -18, [2, 1, 0], 1.1, 12, 2), group(206, -26, [0, 2, 1], 1.1, 10, 2)
    tufts(8, -135, 0, -14, 6, 0.12), tufts(6, -260, -135, -14, 6, 0.2), tufts(4, 112, 240, -12, 5, 0.2)
elif GROVE == 'sahel':
    # date gardens in open country: tall palms and young ones in small stands, wide ground between, dry grass everywhere
    line(-300, [0, 1, 2], 0.18)
    group(-120, -26, [1, 2, 0], 0.95, 10, 1)
    group(-90, -46, [2, 0, 1, 2], 0.75, 12, 1)
    put(-14.8, -9, 2, 1.0, 1)
    put(-12.6, 3.4, BUSH, 1.15), put(-9.4, 3.2, BUSH, 0.8), put(-15, 1, BUSH, 0.9), put(12.2, 3, BUSH, 1)
    group(-182, -18, [2, 1, 0], 1.2, 12, 1), group(-240, -28, [0, 2, 1], 0.9, 12, 1), group(146, -20, [0, 1, 2], 1.1, 12, 1), group(208, -26, [2, 0], 0.9, 8, 1)
    tufts(13, -135, 0, -16, 6, 0), tufts(9, -260, -135, -16, 6, 0.06), tufts(6, 112, 240, -14, 5, 0.06)
elif GROVE == 'sakura':
    # cherries planted close, so that they meet overhead, and old pines standing among them
    line(-260, [1, 1, 0, 1, 2], 0.42)
    group(-114, -30, [1, 0, 1, 2], 1.25, 13, 2)
    for i in range(3):
        put(-86 + i * 6 + rnd.uniform(-0.6, 0.6), -52 - i * 2.5, 1, rnd.uniform(0.84, 1.04), None, True)
    put(-15.9, -9, 1, 1.02, 1)
    for x, z, k in [(-11.9, 3.2, 1.2), (-14.8, 1, 1.05), (-9.5, 3.4, 0.8), (11.2, 3.2, 1), (14.6, 1, 1.2)]:
        put(x, z, BUSH, k)
    group(-178, -18, [1, 2, 0], 1.4, 12, 2), group(-238, -26, [0, 1, 0], 1, 9, 1), group(144, -18, [1, 0, 1], 1.3, 12, 2), group(206, -26, [1, 1, 0], 1.1, 9, 1)
    tufts(8, -135, 0, -14, 6, 0.12), tufts(6, -260, -135, -14, 6, 0.2), tufts(4, 112, 240, -12, 5, 0.2)
elif GROVE == 'maghreb':
    # orange trees in the rows they are planted in, silver olives on the slope, date palms standing over them
    line(-300, [1, 1, 2, 1, 0], 0.33)
    for r, z in enumerate((-28, -40)):
        for i in range(4):
            put(-125 + i * (11 - r * 1.1) + r * 4.4 + rnd.uniform(-0.8, 0.8), z + rnd.uniform(-1, 1), 0 if r < 1 else 1, rnd.uniform(0.9, 1.08), None, True)
    group(-80, -54, [2, 1, 1], 0.7, 9, 1)
    put(-15, -7, 0, 1.06, 0), put(-10.8, -8, 0, 1.0, 1)
    for x, z, k in [(-10.4, 3.4, 1.1), (-14.4, 1, 0.95), (11.5, 3.2, 1.05), (13.9, 1, 1.2)]:
        put(x, z, BUSH, k)
    group(-178, -20, [1, 0, 2], 1.4, 12, 2), group(-238, -28, [2, 1, 0], 0.9, 9, 1), group(142, -20, [1, 0, 2], 1.3, 10, 1), group(204, -26, [2, 1, 1], 0.9, 8, 1)
    tufts(9, -135, 0, -14, 6, 0.1), tufts(6, -260, -135, -14, 6, 0.15), tufts(4, 112, 240, -12, 5, 0.15)
elif GROVE == 'ottoman':
    # the great plane that every such courtyard has, cypresses close together, judas trees where the light comes in
    line(-280, [1, 0, 2, 1], 0.43)
    group(-115, -30, [1, 2, 0, 2], 1.2, 13, 2)
    for x, k, q in [(-82, 0, 0.84), (-79.4, 0, 1.0), (-76.8, 0, 0.9)]:
        put(x, -56 + rnd.uniform(-3, 3), k, q, None, True)
    put(-15.9, -8, 2, 1.04, 0), put(-10.7, -5, 0, 0.88, 1)
    for x, z, k in [(-10.4, 3.4, 1.15), (-14.6, 1, 1), (-8.8, 3.6, 0.8), (11.5, 3.2, 1.1), (13.9, 1, 1.2)]:
        put(x, z, BUSH, k)
    group(-178, -20, [1, 2, 0], 1.4, 12, 2), group(-238, -28, [0, 1, 0], 0.8, 8, 1), group(144, -20, [2, 1, 0], 1.3, 11, 2), group(206, -26, [0, 2, 1], 0.9, 8, 1)
    tufts(8, -135, 0, -14, 6, 0.12), tufts(6, -260, -135, -14, 6, 0.2), tufts(4, 112, 240, -12, 5, 0.2)
elif GROVE == 'south':
    # a mango garden, full and shady, a neem over it and a few date palms above all
    line(-260, [0, 1, 1, 2], 0.44)
    group(-112, -30, [1, 0, 1, 1], 1.25, 13, 2)
    group(-80, -50, [0, 1, 2], 0.62, 9, 1)
    put(-15.9, -9, 1, 1.05, 0)
    for x, z, k in [(-11.9, 3.2, 1.2), (-14.8, 1, 1.05), (-9.4, 3.4, 0.8), (11.2, 3.2, 1), (14.6, 1, 1.2)]:
        put(x, z, BUSH, k)
    group(-178, -18, [0, 1, 1], 1.4, 12, 2), group(-238, -26, [1, 0, 1], 1.1, 9, 1), group(144, -18, [1, 0, 2], 1.3, 12, 2), group(206, -26, [0, 1, 1], 1.1, 9, 1)
    tufts(8, -135, 0, -14, 6, 0.12), tufts(6, -260, -135, -14, 6, 0.2), tufts(4, 112, 240, -12, 5, 0.2)
elif GROVE == 'cool':
    # the edge of a wood: oak and beech in full crown, birches at its margin where the light is
    line(-240, [0, 2, 2, 1], 0.52)
    group(-114, -30, [0, 2, 0, 1], 1.2, 14, 2)
    group(-81, -50, [2, 0, 1], 0.7, 9, 1)
    put(-15.9, -10, 2, 1.06, 0)
    for x, z, k in [(-11.9, 3.2, 1.2), (-14.8, 1, 1.05), (-9.5, 3.4, 0.8), (11.2, 3.2, 1), (14.6, 1, 1.2)]:
        put(x, z, BUSH, k)
    group(-178, -18, [0, 2, 1], 1.4, 12, 2), group(-238, -26, [2, 0, 1], 1.1, 9, 1), group(144, -18, [2, 0, 1], 1.3, 12, 2), group(206, -26, [0, 2, 1], 1.1, 9, 1)
    tufts(9, -135, 0, -14, 6, 0.1), tufts(6, -260, -135, -14, 6, 0.15), tufts(4, 112, 240, -12, 5, 0.15)
else:
    # a garden below the hills: poplars for a windbreak, apricots in their rows, pomegranates, and an old chinar over all
    line(-300, [1, 1, 2, 0], 0.3)
    for r, z in enumerate((-28, -40)):
        for i in range(3):
            put(-124 + i * (13 - r * 1.4) + r * 5 + rnd.uniform(-0.9, 0.9), z + rnd.uniform(-1, 1), 2, rnd.uniform(0.92, 1.1), None, True)
    for i in range(5):
        put(-86 + i * 3.4 + rnd.uniform(-0.4, 0.4), -54 - i * 2.2, 1, rnd.uniform(0.86, 1.04), None, True)
    put(-16, -8, 2, 1.05, 0), put(-9.2, -12, 1, 0.96, 1)
    for x, z, k in [(-12, 3.2, 1.1), (-14.9, 0.5, 1.15), (-9.5, 3.4, 0.8), (11.2, 3.2, 1), (14.6, 1, 1.15)]:
        put(x, z, BUSH, k)
    group(-178, -20, [2, 0, 2], 1.4, 12, 2), group(-238, -28, [1, 1, 2], 0.7, 8, 1), group(144, -20, [2, 1, 2], 1.3, 12, 2), group(206, -26, [1, 2, 0], 1, 9, 1)
    tufts(9, -135, 0, -14, 6, 0.1), tufts(6, -260, -135, -14, 6, 0.16), tufts(4, 112, 240, -12, 5, 0.16)
# grass about the foot of one's own tree, so that it stands in the ground and not upon it
for x, z, k in [(-63.2, 6.2, 0.95), (-55.8, 5.6, 0.85), (-44, 6, 0.75)]:
    put(x, z, TUFT, k, None, True)
stand.sort(key=lambda t: t[1])
kinds = []
for k in range(6):
    row = []
    for p in ('back', 'front', 'fruit'):
        if (k, p) not in box:
            continue
        b, a = box[k, p], at[k, p]
        # the part's edges in metres from the foot, then its place on the sheet
        row += [[round(q, 3) for q in (b[0] / UNIT - FOOT[0], -(FOOT[1] - b[1] / UNIT), (b[2] - b[0]) / UNIT, (b[3] - b[1]) / UNIT)], [round(q, 4) for q in (a[0] / a[2], a[1] / a[3], W / a[2], H / a[3])]]
    if row:
        kinds.append(row)
high = max(t[5] * -kinds[t[4]][0][1] for t in stand) / 100
tallest = max(range(3), key=lambda k: size[k, 'back'][1])
print(json.dumps(({'sheet': 'palms'} if GROVE == 'sahel' else {}) | {'tall': round(high * H / size[tallest, 'back'][1], 3), 'at': kinds, 'set': stand}).replace(' ', ''))
if GROVE or LAY:
    sys.exit()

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
