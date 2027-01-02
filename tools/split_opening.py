"""The words of the two opening pages, verse by verse, for a lesson: python tools/split_opening.py
Takes web/img/quran-1.svg and quran-2.svg (tools/build_mushaf_titles.py) apart into quran-<page>-<verse>.svg, the basmalah over al-Baqarah as 2-0. No outline is
changed: each one goes, letter for letter, to the verse whose place on the page it stands in (quran-data.js, "a"), and the
script stops unless every outline went to one verse, in the order in which it was drawn."""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
read = lambda *p: open(os.path.join(ROOT, *p), encoding='utf-8').read()
data = read('web', 'js', 'quran-data.js')
art = json.JSONDecoder().raw_decode(data[data.index('"a":{"1"') + 4:])[0]
SCALE, FIRST, STEP = 3.826, 716.7, 81.59     # as in build_mushaf_titles.py


def box(q):
    """the corners an outline runs through"""
    xs, ys = [], []
    for c, a in re.findall(r'([A-Za-z])([^A-Za-z]*)', q):
        n = [float(v) for v in re.findall(r'-?\d*\.?\d+', a)]
        if c == 'M':
            x, y = n
            xs.append(x), ys.append(y)
        step = {'l': 2, 'c': 6}.get(c)
        for k in range(0, len(n), step) if step else ():
            x, y = x + n[k + step - 2], y + n[k + step - 1]
            xs.append(x), ys.append(y)
    return min(xs), min(ys), max(xs), max(ys)


for page in '12':
    svg = read('web', 'img', 'quran-%s.svg' % page)
    head, d, tail = re.match(r'(.* d=")([^"]+)(".*)', svg, re.S).groups()
    parts = re.findall(r'M[^M]+', d)
    assert ''.join(parts) == d
    places = [x for x in art[page] if len(x) > 3]      # verse, left, width, where the letters stand
    went = []
    for q in parts:
        b = box(q)
        x, y = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
        if y < FIRST - 90:                              # the sūrah's name
            went.append(-1)
            continue
        row = min(range(7), key=lambda i: abs(FIRST + STEP * i - 3.2 * SCALE - y))
        on = [i for i, a in enumerate(places) if abs(a[3] - FIRST - STEP * row) < 1]
        went.append(min(on, key=lambda i: max(places[i][1] - x, x - places[i][1] - places[i][2], 0)))
        a = places[went[-1]]
        assert a[1] - 1 <= x <= a[1] + a[2] + 1, (page, a, x)
    assert went == sorted(went) and set(went) == set(range(-1, len(places))), went
    for verse in sorted({a[0] for a in places}):
        mine = ''.join(q for q, i in zip(parts, went) if i >= 0 and places[i][0] == verse)
        with open(os.path.join(ROOT, 'web', 'img', 'quran-%s-%d.svg' % (page, verse)), 'w', encoding='utf-8', newline='\n') as f:
            f.write(head + mine + tail)
        print('page', page, 'verse', verse, len(mine) // 1024, 'KB')
