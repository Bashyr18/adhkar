"""No ink touches other ink. Every page is laid out from what the app carries (web/js/quran-data.js), and the ink of each
word, medallion and bismillāh is looked at: nothing may touch what stands beside it, above it or below it.

    python tools/check_ink.py        about half a minute; needs the page fonts (tools/fetch_mushaf.py)"""
import concurrent.futures as cf, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import mushaf_ink as ink
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont
from quran_data import load

Q = load()


def page(p):
    f, at, out, bad, sizes = ink.font(p), 0, {}, [], 0
    for l, row in enumerate(Q['l'][p - 1].split('|'), 1):
        if not row or row[0] == '^':
            continue
        c, head, codes, own = re.match(r'^(c?)([^:]*):([^;]*);?(.*)$', row).groups()
        head = [float(v) for v in head.split(',')] + [0, 0, 0]
        own = dict(x.split('=') for x in own.split() if '=' in x), {int(x[:-1]) for x in own.split() if x[-1] == '!'}
        s = (head[3] or 1000) / 1000
        sizes += s != 1
        ps, gaps = [], []
        for i, k in enumerate(codes):
            n = 1 if k in 'E*S' else int(k)
            if k == 'E':
                ps.append((ink.SEAL, 60.0))
            else:
                (m, a), w = ink.word(f, Q['o'][at:at + n]), f.getlength(Q['o'][at:at + n]) / ink.FINE
                if i in own[1]:
                    m = m & ~ink.dust(m, a, w)
                ps.append((ink.shrink((m, a), s), w * s))
            at += n
            if i < len(codes) - 1:
                side = k == 'E' or codes[i + 1] == 'E'
                gaps.append(float(own[0].get(str(i), head[1] if side else head[0])) * .065)
        width = sum(w for _, w in ps) + sum(gaps)
        if not c and abs(width - ink.MEASURE) > 1.5:      # a point and a half on a page 975 wide
            bad.append((p, l, 'fills %.1f' % width))
        ed = [ink.edges(q, w) for q, w in ps]
        for i, g in enumerate(gaps):
            if (v := ink.apart(ed[i], ed[i + 1], 0) + g) < (2 if 'E' in codes[i:i + 2] else .4):
                bad.append((p, l, 'words %d and %d are %.1f apart' % (i, i + 1, v)))
        x = object.__new__(ink.Line)
        x.kinds, x.set, x.gaps, x.mid, x.width = codes, ps, gaps, c, width
        out[l] = x.ink(), head[2]
    for l in out:
        if l + 1 in out and (v := ink.clear(out[l][0], out[l + 1][0], ink.PITCH + out[l + 1][1] - out[l][1])) < 1.5:
            bad.append((p, l, 'line stands %.1f above the next' % v))
    return bad, sizes


if __name__ == '__main__':
    with cf.ProcessPoolExecutor(min(8, os.cpu_count() or 1)) as ex:
        got = list(ex.map(page, range(3, 605), chunksize=8))
    bad = [x for b, _ in got for x in b]
    # the titles stand clear of the bands of their banners (77.4 apart, the title 38.3 in size: web/quran.css)
    f = TTFont(os.path.join(ink.ROOT, 'web', 'fonts', 'mushaf-art.woff2'))
    gs, cm = f.getGlyphSet(), f.getBestCmap()
    for s in range(1, 115):
        b = BoundsPen(gs)
        gs[cm[0xE000 + s]].draw(b)
        room = 38.7 - max(b.bounds[3], -b.bounds[1]) * .0383
        if room < 4:
            bad.append((Q['s'][s - 1][5], 0, 'the title of sūrah %d stands %.1f from its band' % (s, room)))
    for x in bad[:40]:
        print('page %d line %d: %s' % x)
    print(len(bad), 'places where ink touches or a line is not full;', sum(s for _, s in got), 'lines set a little smaller')
    sys.exit(bool(bad))
