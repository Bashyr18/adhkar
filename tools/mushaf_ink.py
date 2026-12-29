"""Where the ink of each line of the muṣḥaf lies, for tools/build_quran.py to space the lines by, and for
tools/check_ink.py to prove that nothing touches. Everything is in units of a page 975 wide."""
import io, os
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZE, UP, DOWN = 65, 110, 70        # the letters' size; how far above and below the line ink is looked for
FINE = 4                            # drawn this many times larger
NONE = 9e3


def font(p):
    t = TTFont(os.path.join(ROOT, 'build', 'mushaf', 'p%d.woff2' % p))
    t.flavor = None
    b = io.BytesIO()
    t.save(b)
    b.seek(0)
    return ImageFont.truetype(b, SIZE * FINE)


def word(f, c):
    """a word's ink: (bitmap of UP+DOWN rows, where its first column stands from the word's left edge)"""
    c = c[::-1]                     # laid from the left by this library; read from the right
    x0, y0, x1, y1 = f.getbbox(c, anchor='ls')
    a = int(np.floor(x0 / FINE))
    w = int(np.ceil(x1 / FINE)) - a + 1
    im = Image.new('L', (w * FINE, (UP + DOWN) * FINE), 0)
    ImageDraw.Draw(im).text((-a * FINE, UP * FINE), c, font=f, fill=255, anchor='ls')
    return np.asarray(im.resize((w, UP + DOWN), Image.BOX)) > 60, a


def _seal():
    k = 8
    im = Image.new('L', (66 * k, (UP + DOWN) * k), 0)
    d = ImageDraw.Draw(im)
    P = lambda x, y: ((x + 33) * k, (y - 23.5 + UP) * k)
    for s in (1, -1):
        d.polygon([P(x, y * s) for x, y in ((0, -41), (4, -36.6), (12, -30.5), (23.5, -26), (29.4, -22.6), (21, -17.9), (15, -14),
                                          (-15, -14), (-21, -17.9), (-29.4, -22.6), (-23.5, -26), (-12, -30.5), (-4, -36.6))], fill=255)
    a, b = P(-30.5, -30.5), P(30.5, 30.5)
    d.ellipse([a, b], fill=255)
    return np.asarray(im.resize((66, UP + DOWN), Image.BOX)) > 60, -3


SEAL = _seal()                      # stands 60 wide in the line


def edges(piece, adv):
    """for each row, how far the ink stops short of the piece's left edge and of its right edge (negative: beyond it)"""
    m, a = piece
    some = m.any(1)
    left = np.where(some, a + m.argmax(1), NONE)
    right = np.where(some, adv - (a + m.shape[1] - m[:, ::-1].argmax(1)), NONE)
    return left, right


def apart(right_piece, left_piece, reach=2):
    """the least distance across between the ink of a piece and of the one after it (to its left), a hair of height allowed"""
    l, r = right_piece[0], left_piece[1]
    grow = lambda v: np.min([np.roll(v, s) for s in range(-reach, reach + 1)], axis=0)
    return float((grow(l) + r).min())

# ---------- setting a page ----------
PITCH, LINE1, RIGHT, MEASURE = 96.79, 185, 930, 894


def bismillah():
    """the ink of the bismillāh that stands under a banner, a row of the page wide, its middle on the line"""
    f = TTFont(os.path.join(ROOT, 'web', 'fonts', 'mushaf-art.woff2'))
    f.flavor = None
    b = io.BytesIO()
    f.save(b)
    b.seek(0)
    f = ImageFont.truetype(b, 32 * FINE)
    im = Image.new('L', (1100 * FINE, (UP + DOWN) * FINE), 0)
    t = '\ue300\ue301'
    ImageDraw.Draw(im).text(((975 / 2 + 60) * FINE - f.getlength(t) / 2, UP * FINE), t, font=f, fill=255, anchor='ls')
    return np.asarray(im.resize((1100, UP + DOWN), Image.BOX)) > 60


BIS = bismillah()


def dust(m, a, w):
    """a speck the font carries well clear of the word it belongs to (fifteen in the whole muṣḥaf)"""
    from scipy.ndimage import find_objects, label
    n, _ = label(m, np.ones((3, 3)))
    bad = [j for j, b in enumerate(find_objects(n), 1) if a + b[1].stop < -9 or a + b[1].start > w + 9]
    return np.isin(n, bad) if bad else None


def shrink(piece, s):
    m, a = piece
    if s == 1:
        return piece
    h, w = round((UP + DOWN) * s), max(1, round(m.shape[1] * s))
    im = np.asarray(Image.fromarray(m.astype(np.uint8) * 255).resize((w, h), Image.BOX)) > 90
    out = np.zeros((UP + DOWN, w), bool)
    top = UP - round(UP * s)
    out[top:top + h] = im
    return out, round(a * s)


class Line:
    """one line: its pieces (kind, ink, width), and the spaces between them that keep all ink apart"""

    def __init__(self, kinds, pieces, mid, natural, loose):
        self.kinds, self.mid, self.s, self.dy = kinds, mid, 1, 0
        self.pieces, self.dust = [], []
        for i, (k, (m, a), w) in enumerate(zip(kinds, *zip(*pieces))):
            d = None if k in 'E*S' else dust(m, a, w)
            if d is not None:
                self.dust.append(i)
                m = m & ~d
            self.pieces.append(((m, a), w))
        self.seal = [(a == 'E') + (b == 'E') for a, b in zip(kinds, kinds[1:])]
        self.orn = [(a in '*S') or (b in '*S') for a, b in zip(kinds, kinds[1:])]
        self.space(natural, loose)

    def needs(self, s, seal, word):
        ps = [(shrink(p, 1 if k == 'E' else s), w * (1 if k == 'E' else s)) for k, (p, w) in zip(self.kinds, self.pieces)]
        ed = [edges(p, w) for p, w in ps]
        a0 = [apart(ed[i], ed[i + 1]) for i in range(len(ed) - 1)]
        # two words may stand in one another's arms, as in print, but not touch; none is pushed past a word's own width
        return ps, a0, [min(40, (seal if n else word) - a) for n, a in zip(self.seal, a0)]

    def space(self, natural, loose):
        tries = [(1, 5, 2), (1, 4, 1.5), (1, 3.5, 1.2)] + [(round(1 - i / 200, 3), 3.5, 1.2) for i in range(1, 13)]
        for s, seal, wd in tries:
            ps, a0, need = self.needs(s, seal, wd)
            total = sum(w for _, w in ps)
            if self.mid:
                self.gaps = [
                    max(n, min(0., 10. - a) if (side and not orn) else (0. if side else natural))
                    for n, side, orn, a in zip(need, self.seal, self.orn, a0)
                ]
                self.g, self.e = natural, 0
                break
            room = MEASURE - total
            # share justification across every space alike, and trim excessive built-in glyph sidebearings
            # beside verse medallions (never crowding ḥizb/sajdah overlays, and always keeping full ink clearance)
            def gaps_for(c):
                return [
                    max(n, min(c, 10. + max(0., c) - a) if (side and not orn) else (max(0., c) if side else c))
                    for n, side, orn, a in zip(need, self.seal, self.orn, a0)
                ]
            if sum(gaps_for(-9.)) > room and s > .94:
                continue
            a, b = -9., 60.
            for _ in range(40):
                c = (a + b) / 2
                a, b = (c, b) if sum(gaps_for(c)) < room else (a, c)
            self.g, self.e = a, a
            self.gaps = gaps_for(a)
            break
        self.s, self.set = s, ps
        self.width = sum(w for _, w in ps) + sum(self.gaps)

    def ink(self):
        """the line's ink laid out on a strip of the page 1100 wide (60 of margin beyond each edge): words, medallions"""
        words, seals = np.zeros((UP + DOWN, 1100), bool), np.zeros((UP + DOWN, 1100), bool)
        x = 60 + ((975 + self.width) / 2 if self.mid else RIGHT)
        for i, (k, ((m, a), w)) in enumerate(zip(self.kinds, self.set)):
            x -= w
            X = int(round(x + a))
            t = seals if k == 'E' else words
            c0, c1 = max(0, X), min(1100, X + m.shape[1])
            t[:, c0:c1] |= m[:, c0 - X:c1 - X]
            if i < len(self.gaps):
                x -= self.gaps[i]
        return words | seals


def clear(above, below, pitch=PITCH):
    """how far the ink of one line stands above that of the next, a hair to each side allowed"""
    wide = lambda v, f: f([np.roll(v, s) for s in (-2, -1, 0, 1, 2)], axis=0)
    low = wide(np.where(above.any(0), UP + DOWN - above[::-1].argmax(0), -999), np.max)
    top = np.where(below.any(0), below.argmax(0), 9999)
    return float((pitch + top - low).min())
