"""Proves the pages the reader draws: every word of all 604, looked for where it should stand on a second published copy of
the same printing (Quran for Android's images of the Madinah muṣḥaf, 1024 wide; fetched into build/mushaf/check, not
shipped). Each word's own shape, taken from the page's font and placed by web/js/quran-data.js, must lie on ink there, on
its own line and at its own place, in its order; and once all are laid down, no ink of any line may be left over: so
nothing is missing, nothing is added and nothing has moved.

    python -I tools/check_mushaf.py [first] [last]"""
import concurrent.futures as cf, io, json, os, re, sys, urllib.request

import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import binary_dilation
from scipy.signal import fftconvolve

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHECK = os.path.join(ROOT, 'build', 'mushaf', 'check')
URL = 'https://files.quran.app/hafs/madani/width_1024/page%03d.png'
FINE = 504
SIZE, GOOD = 63.6, 0.93   # the letter size of that copy; how much of a word must lie on its ink


def data():
    sys.path.insert(0, os.path.join(ROOT, 'tools'))
    from quran_data import load
    return load()


def words(q, p):
    """each line of the page: its glyph strings, a verse's end marked"""
    at, out = 0, []
    for row in q['l'][p - 1].split('|'):
        line = []
        for k in re.sub(r'^[^:]*:', '', row).split(';')[0] if not row.startswith('^') else '':
            n = 1 if k in 'E*S' else int(k)
            line.append((q['o'][at:at + n], k))
            at += n
        out.append(line)
    return out


def ink(font, c):
    c = c[::-1]     # this library lays glyphs from the left; the word reads from the right
    # drawn eight times larger and brought down, so that no pixel grid bends the letters
    x0, y0, x1, y1 = font.getbbox(c, anchor='ls')
    k = FINE / SIZE
    a, b = int(np.floor(x0 / k)), int(np.floor(y0 / k))
    w, h = int(np.ceil(x1 / k)) - a + 1, int(np.ceil(y1 / k)) - b + 1
    im = Image.new('L', (round(w * k), round(h * k)), 0)
    ImageDraw.Draw(im).text((-a * k, -b * k), c, font=font, fill=255, anchor='ls')
    im = im.resize((w, h), Image.BOX)
    return (np.asarray(im) > 110).astype(np.float32), a, b, font.getlength(c) / k


def page(p):
    # one or two pages of that copy were made a shade smaller than the rest
    best = look(p, SIZE)
    if len(best[2]) > 12:
        best = min([best] + [look(p, s) for s in (60.0, 60.6, 61.2, 61.8, 62.4, 63.0, 64.2)], key=lambda r: len(r[2]))
    return best


def look(p, size):
    global SIZE
    SIZE = size
    q = data()
    f = os.path.join(CHECK, '%03d.png' % p)
    if not os.path.exists(f):
        os.makedirs(CHECK, exist_ok=True)
        open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(URL % p, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read())
    im = Image.open(f).convert('RGBA')
    flat = Image.new('RGBA', im.size, 'white')
    flat.alpha_composite(im)
    page_ink = (np.asarray(flat.convert('L')) < 120).astype(np.float32)
    H, W = page_ink.shape
    near = binary_dilation(page_ink > 0).astype(np.float32)      # a hair's breadth allowed, for the finest marks
    ttf = TTFont(os.path.join(ROOT, 'build', 'mushaf', 'p%d.woff2' % p))
    ttf.flavor = None
    b = io.BytesIO()
    ttf.save(b)
    b.seek(0)
    font = ImageFont.truetype(b, FINE)
    low, seen, spare = [], 0, []
    cover = np.zeros_like(page_ink, dtype=bool)
    for l, line in enumerate(words(q, p), 1):
        if not line:
            continue
        g = [ink(font, c) for c, _ in line]
        total = sum(x[3] for x in g)
        left, edge = 52, 984
        gap = (edge - left - total) / max(1, len(g) - 1)
        if gap > 14 or p < 3:
            gap = 0
            edge = (left + edge + total) / 2
        x, y = edge, 93 + (l - 1) * 107.1           # the line's baseline on that copy
        before = W + 99
        for i, ((m, ox, oy, adv), (c, k)) in enumerate(zip(g, line)):
            if True:
                h, w = m.shape
                X, Y = int(x - adv + ox), int(y + oy)
                pad, py = (330, 200) if p < 3 else (40, 40)
                x0, x1, y0, y1 = max(0, X - pad), min(W, X + w + pad), max(0, Y - py), min(H, Y + h + py)
                win = near[y0:y1, x0:x1]
                score = 0.0
                if win.shape[0] >= h and win.shape[1] >= w:
                    r = fftconvolve(win, m[::-1, ::-1], mode='valid')
                    # a short word may stand twice on a line: of two like places, the nearer
                    near_by = r / m.sum() - 0.004 * np.abs(np.arange(r.shape[1]) - (X - x0))[None, :]
                    a, b = np.unravel_index(near_by.argmax(), r.shape)
                    score = float(r[a, b] / m.sum())
                    X, Y = x0 + int(b), y0 + int(a)
                    cover[Y:Y + h, X:X + w] |= m > 0
                    start = X - ox + adv        # where the pen begins the word: a tail may sweep under the one before
                    if k != 'E':            # our own medallions stand for that copy's plain ones
                        if start >= before + 4:
                            low.append((l, i + 1, 'out of order'))
                        before = start
                seen += k not in 'E*S'
                if score < (GOOD if k not in 'E*S' else 0.7):
                    low.append((l, i + 1, round(score, 2)))
            x -= adv + gap
    # what no word accounts for, line by line (a banner and a bismillāh stand on lines without words)
    rest = (page_ink > 0) & ~binary_dilation(cover, iterations=3)
    rows = words(q, p)
    for l, line in enumerate(rows, 1):
        if line and p > 2:
            y = int(93 + (l - 1) * 107.1)
            banner = l < 15 and not rows[l]
            n = int(rest[max(0, y - 52):y + (4 if banner else 22)].sum())
            if n > 80:
                low.append((l, 'ink left over', n))
    return p, seen, low


if __name__ == '__main__':
    a, z = (int(x) for x in (sys.argv[1:] + ['1', '604'][len(sys.argv) - 1:]))
    total, bad = 0, 0
    with cf.ProcessPoolExecutor(10) as ex:
        for p, n, low in ex.map(page, range(a, z + 1), chunksize=8):
            total += n
            if low:
                bad += len(low)
                print('page', p, low, flush=True)
    print('%d words on pages %d to %d, %d not found where they should be' % (total, a, z, bad))
