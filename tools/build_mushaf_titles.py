"""The titles of the sūrahs, the names at the head of each page, the bismillāh and the words of the two opening pages, taken
as outlines from the King Fahd Complex's own digital muṣḥaf (tools/fetch_mushaf_titles.py) into one small font. Nothing is
redrawn: each outline is copied point for point, at a hundred units to the point.
Needs PyMuPDF and fontTools; run by hand, its results are in the repository:
  web/fonts/mushaf-art.woff2, web/img/quran-1.svg and quran-2.svg (the words of the opening pages), and
  tools/src/mushaf/art.json (where each verse stands on those two), which tools/build_quran.py puts with the pages."""
import io, json, os, sys
import fitz
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.t2CharStringPen import T2CharStringPen

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AI = os.path.join(ROOT, 'build', 'mushaf', 'ai')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from quran_data import load
Q = load()


def page(n):
    return fitz.open(os.path.join(AI, '%03d.ai' % n), filetype='pdf')[0].get_drawings()


def dark(d):
    c = d.get('fill')
    return bool(c) and max(c) < 0.3


def contours(d):
    """The closed outlines of one filled drawing: [(segments, polygon, box)]."""
    out, cur, end = [], [], None

    def close():
        if cur:
            poly = []
            for k in cur:
                if k[0] == 'l':
                    poly.append(k[1])
                else:
                    a, b, c, e = k[1:]
                    for t in (0, .25, .5, .75):
                        u = 1 - t
                        poly.append(tuple(u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * e[i] for i in (0, 1)))
            xs, ys = [p[0] for p in poly], [p[1] for p in poly]
            out.append((list(cur), poly, (min(xs), min(ys), max(xs), max(ys))))
    for it in d['items']:
        if it[0] == 'l':
            k = ('l', tuple(it[1]), tuple(it[2]))
        elif it[0] == 'c':
            k = ('c',) + tuple(tuple(p) for p in it[1:5])
        elif it[0] == 're':
            close()
            r = it[1]
            c = [(r.x0, r.y0), (r.x1, r.y0), (r.x1, r.y1), (r.x0, r.y1)]
            cur = [('l', c[i], c[(i + 1) % 4]) for i in range(4)]
            close()
            cur, end = [], None
            continue
        else:
            sys.exit('an outline of a kind not met before: ' + it[0])
        if end is None or abs(k[1][0] - end[0]) + abs(k[1][1] - end[1]) > 1e-3:
            close()
            cur = []
        cur.append(k)
        end = k[-1]
    close()
    return out


def area(p):
    return sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p))) / 2


def within(pt, poly):
    x, y, hit = pt[0], pt[1], False
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i - 1], poly[i]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            hit = not hit
    return hit


def box(cs):
    return (min(c[2][0] for c in cs), min(c[2][1] for c in cs), max(c[2][2] for c in cs), max(c[2][3] for c in cs))


# the height a title may take, in points: between the bands of the banner (77.4 of the page's units), less 4.5 on each side;
# a title is set at 38.3 units (web/quran.css) to its size of ten points
ROOM = (77.4 - 9) / 3.83
glyphs, widths, names, where = {'.notdef': None}, {'.notdef': 500}, {}, {}


def glyph(code, cs, y0, size=1):
    """One glyph from outlines, its left edge at 0 and y0 of the page on the baseline. The page fills by even and odd; a font
    by direction: so each outline is turned by how deep it lies inside the others."""
    b = box(cs)
    f = lambda p: (round((p[0] - b[0]) * 100 * size), round((y0 - p[1]) * 100 * size))
    pen = T2CharStringPen(round((b[2] - b[0]) * 100 * size), None)
    for i, (seg, poly, bb) in enumerate(cs):
        deep = sum(1 for j, o in enumerate(cs) if j != i and o[2][0] <= bb[0] and o[2][1] <= bb[1] and o[2][2] >= bb[2]
                   and o[2][3] >= bb[3] and within(poly[0], o[1]))
        seg = list(seg)
        if (area(poly) > 0) == (deep % 2 == 0):     # the page's y runs down
            seg = [('l', k[2], k[1]) if k[0] == 'l' else ('c', k[4], k[3], k[2], k[1]) for k in reversed(seg)]
        pen.moveTo(f(seg[0][1]))
        for k in seg:
            if k[0] == 'l':
                pen.lineTo(f(k[2]))
            else:
                pen.curveTo(f(k[2]), f(k[3]), f(k[4]))
        pen.closePath()
    n = 'u%04X' % code
    glyphs[n], widths[n], names[code] = pen.getCharString(), round((b[2] - b[0]) * 100 * size), n
    return b


# ---------- the titles in their banners ----------
opens = {}
for i, x in enumerate(Q['s']):
    opens.setdefault(x[5], []).append(i + 1)
cache, seen = {}, set()
bism = {}
for p, list_ in sorted(opens.items()):
    d = cache[p] = page(p)
    ink = [c for x in d if dark(x) for c in contours(x)]
    if p < 3:
        frames = [(160, 135, 222, 160)]
    else:
        frames = sorted(tuple(x['rect']) for x in d if not dark(x) and x['rect'].width > 200 and x['rect'].height < 40)
        frames.sort(key=lambda r: r[1])
    if len(frames) != len(list_):
        print('page', p, 'has', len(frames), 'banners for', list_)
        list_ = list_[:len(frames)] if len(frames) < len(list_) else list_
        frames = frames[:len(list_)]
    for s, r in zip(list_, frames):
        cs = [c for c in ink if r[0] < (c[2][0] + c[2][2]) / 2 < r[2] and r[1] - 2 < (c[2][1] + c[2][3]) / 2 < r[3] + 2]
        # the tallest titles touch the band in print; here each stands in the middle of its banner with room above and below
        b = box(cs)
        glyph(0xE000 + s, cs, (b[1] + b[3]) / 2, min(1, ROOM / (b[3] - b[1])))
        seen.add(s)
        # the bismillāh under it
        if p > 2 and Q['s'][s - 1][4]:
            y = r[3]
            cs = [c for c in ink if y + 1 < (c[2][1] + c[2][3]) / 2 < y + 21 and 100 < (c[2][0] + c[2][2]) / 2 < 330]
            bism[s] = (len(cs), [round(v - o, 1) for v, o in zip(box(cs), (0, y, 0, y))])
assert len(seen) == 114, sorted(set(range(1, 115)) - seen)

# ---------- the bismillāh above a sūrah: as over al-ʿAlaq, and with the shaddah it has over at-Tīn and al-Qadr ----------
# in two pieces, its first word and the rest: some screens cut a single shape that wide
for code, s in ((0xE300, 96), (0xE302, 95)):
    p = Q['s'][s - 1][5]
    r = sorted((tuple(x['rect']) for x in cache[p] if not dark(x) and x['rect'].width > 200 and x['rect'].height < 40),
               key=lambda r: r[1])[opens[p].index(s)]
    cs = [c for x in cache[p] if dark(x) for c in contours(x)
          if r[3] + 1 < (c[2][1] + c[2][3]) / 2 < r[3] + 20.5 and r[0] + 40 < (c[2][0] + c[2][2]) / 2 < r[2] - 40]
    b = box(cs)
    cut = b[0] + 0.6 * (b[2] - b[0])
    rest = [c for c in cs if (c[2][0] + c[2][2]) / 2 < cut]
    word = [c for c in cs if c not in rest]
    glyph(code, rest, (b[1] + b[3]) / 2)
    glyph(code + 1, word, (b[1] + b[3]) / 2)
    widths['u%04X' % code] = round((box(word)[0] - b[0]) * 100)


# ---------- the names at the head of a page ----------
def headed(p):
    """The sūrahs named above page p in this printing: the one that has most of it, or, where the last juzʾ opens two or three
    on a page, each of them."""
    new = [(s, Q['s'][s - 1][6]) for s in opens.get(p, [])]
    if p > 590 and len(new) > 1:
        return [s for s, _ in new]
    return [s for s, l in new if l < 10][-1:] or [Q['p'][p - 1][0]]


def juz(p):
    if p == 62:      # its second verse opens the fourth juzʾ, and the printing names that one
        return 4
    return max(j + 1 for j, x in enumerate(Q['j']) if x[2] < p or (x[2] == p and (x[0], x[1]) == tuple(Q['p'][p - 1])))


widths_of = {}
for f in sorted(os.listdir(AI)):
    p = int(f[:3])
    if p < 3:
        continue
    top = sorted((d for d in (cache.get(p) or page(p)) if dark(d) and d['rect'].y1 < 60), key=lambda d: d['rect'].x0)
    assert len(top) == 2, (p, 'the head of the page is not two names')
    ink = sorted(contours(top[0]), key=lambda c: -c[2][2])
    parts, edge = [[]], None          # right to left, a new name after each wide gap
    for c in ink:
        if edge is not None and c[2][2] < edge - 7:
            parts.append([])
            edge = None
        parts[-1].append(c)
        edge = min(edge if edge is not None else 1e9, c[2][0])
    want = headed(p)
    assert len(parts) == len(want), (p, len(parts), want)
    for s, cs in zip(want, parts):
        b = box(cs)
        w = widths_of.setdefault(s, b[2] - b[0])
        assert abs(w - (b[2] - b[0])) < 1.2, ('the name over page', p, 'is not that of sūrah', s, w, b[2] - b[0])
        if 0xE100 + s not in names:
            glyph(0xE100 + s, cs, (b[1] + b[3]) / 2)
    j = juz(p)
    cs = contours(top[1])
    b = box(cs)
    w = widths_of.setdefault('j%d' % j, b[2] - b[0])
    assert abs(w - (b[2] - b[0])) < 1.2, ('the juzʾ over page', p, 'is not', j, w, b[2] - b[0])
    if 0xE200 + j not in names:
        glyph(0xE200 + j, cs, (b[1] + b[3]) / 2)
gone = [s for s in range(1, 115) if 0xE100 + s not in names], [j for j in range(1, 31) if 0xE200 + j not in names]
assert gone == ([1], []), gone      # al-Fātiḥah's page has no name above it

# ---------- the opening pages: a drawing of the words for each, and where each verse's part of each line stands in it ----------
# Measured on the owner's copy of al-Fātiḥah's page, in units of a page 975 wide: the size of the letters and the title, the
# first line and the space between lines, the middle of each part of a line, and each medallion.
SCALE, TITLE, FIRST, STEP, TOP = 3.826, 3.97, 716.7, 81.59, 475.1
MIDS = {(0, 1): 438.3, (1, 2): 433, (2, 3): 588.9, (2, 4): 288, (3, 5): 492.2, (3, 6): 156.1, (4, 6): 555, (4, 7): 246,
        (5, 7): 408.6, (6, 7): 437.9}
SEALS = {1: (258, 707.9), 2: (193, 785.4), 3: (450.3, 867.7), 4: (126.6, 862.2), 5: (239, 951.6), 6: (401.5, 1035.9),
         7: (293.2, 1195.7)}


def path(cs, k, dx, dy):
    """Outlines as an SVG path, k times as large and moved."""
    out = []
    n = lambda v: ('%.2f' % v).rstrip('0').rstrip('.').replace('-0.', '-.').lstrip('0') or '0'
    for seg, _, _ in cs:
        x, y = (round(seg[0][1][i] * k + d, 2) for i, d in ((0, dx), (1, dy)))
        out.append('M%s %s' % (n(x), n(y)))
        for q in seg:
            pts = [(round(p[0] * k + dx, 2), round(p[1] * k + dy, 2)) for p in q[2:]]
            t = ' '.join(n(v) for p in pts for v in (p[0] - x, p[1] - y)).replace(' -', '-')
            out.append(q[0] + t)
            x, y = pts[-1]
        out.append('z')
    return ''.join(out)


art = {}
for p in (1, 2):
    d = cache[p]
    middle = 408.8 if p == 1 else 975 - 408.8
    seals = sorted((tuple(x['rect']) for x in d[1:] if not dark(x)), key=lambda r: (round(r[1] / 21), -r[0]))
    body = max((x for x in d if dark(x)), key=lambda x: len(x['items']))
    head = max((x for x in d if dark(x) and x['rect'].y1 < 160), key=lambda x: len(x['items']))
    lines = [212.6 + 21.33 * i for i in range(7)]      # where the letters stand, line by line
    rows = [[] for _ in range(7)]
    for c in contours(body):
        y = (c[2][1] + c[2][3]) / 2
        rows[min(range(7), key=lambda i: abs(lines[i] - 3.2 - y))].append(c)
    cs = contours(head)
    b = box(cs)
    draw = [path(cs, TITLE, middle - 2.6 * (1 if p == 1 else -1) - (b[0] + b[2]) / 2 * TITLE, TOP - (b[1] + b[3]) / 2 * TITLE)]
    art[p], a = [], 1 if p == 1 else 0
    for i, row in enumerate(rows):
        marks = [r for r in seals if abs((r[1] + r[3]) / 2 - lines[i] + 1.2) < 8]
        right, y0 = 1e9, FIRST + STEP * i
        for k, e in enumerate([r[0] for r in marks] + [-1]):
            cs = [c for c in row if e < (c[2][0] + c[2][2]) / 2 < right]
            if cs:
                b = box(cs)
                mid = MIDS[(i, a)] if p == 1 else middle + ((b[0] + b[2]) / 2 - 191.34) * SCALE
                draw.append(path(cs, SCALE, mid - (b[0] + b[2]) / 2 * SCALE, y0 - lines[i] * SCALE))
                w = (b[2] - b[0]) * SCALE
                art[p].append([a, round(mid - w / 2, 1), round(w, 1), round(y0, 1)])
            if k < len(marks):
                r = marks[k]
                x, y = SEALS[a] if p == 1 else (round(middle + ((r[0] + r[2]) / 2 - 191.34) * SCALE, 1), round(y0 - 9.5, 1))
                art[p].append([a, x, y])
                a += 1
            right = e
        if p == 2 and i == 0:
            a = 1
    svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 975 1896"><path fill-rule="evenodd" d="%s"/></svg>\n' % ''.join(draw)
    io.open(os.path.join(ROOT, 'web', 'img', 'quran-%d.svg' % p), 'w', encoding='utf-8', newline='\n').write(svg)
    print('page', p, len(svg) // 1024, 'KB', [x[0] for x in art[p]])
json.dump(art, open(os.path.join(ROOT, 'tools', 'src', 'mushaf', 'art.json'), 'w'), separators=(',', ':'))

# ---------- the font ----------
from fontTools.ttLib import TTFont
order = list(glyphs)
pen = T2CharStringPen(500, None)
glyphs['.notdef'] = pen.getCharString()
fb = FontBuilder(1000, isTTF=False)
fb.setupGlyphOrder(order)
fb.setupCharacterMap(names)
fb.setupCFF('MushafArt', {'FullName': 'Mushaf Art'}, glyphs, {})
fb.setupHorizontalMetrics({g: (widths[g], 0) for g in order})
fb.setupHorizontalHeader(ascent=700, descent=-700)
fb.setupNameTable({'familyName': 'Mushaf Art', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=700, sTypoDescender=-700, usWinAscent=700, usWinDescent=700)
fb.setupPost()
fb.font.flavor = 'woff2'
out = os.path.join(ROOT, 'web', 'fonts', 'mushaf-art.woff2')
fb.font.save(out)
print(len(order) - 1, 'pieces,', os.path.getsize(out) // 1024, 'KB')
