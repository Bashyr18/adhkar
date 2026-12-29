"""The whole Madinah muṣḥaf for the reader: 604 pages of 15 lines, as the King Fahd Complex set them (1405).

Nothing is retyped. The words are glyphs of the Complex's own page fonts and stand on the lines it gave them
(tools/src/mushaf, from tools/fetch_mushaf.py). This script only packs that map and works out the one space each line
needs so that it fills the page's measure, as in print. The app draws the page from it (web/js/mushaf.js).

A line is a string, read right to left as the line is: a digit is a word of that many glyphs, E closes a verse, * is
the star that opens a quarter of a ḥizb, and S the sign of a sajdah. Before a colon stand, in thousandths of the letter
size, the space between words and that beside a medallion, then how far the line is moved down, then the size of its letters
where they are a little smaller; "c" there means the line stands in the middle. After a semicolon come the places that need
a space of their own (tools/mushaf_ink.py measures the ink, so that nothing touches), and "!" for a word whose shape carries
a speck of dust, to be cut off. A line without words is a banner or a bismillāh ("^" and how far it is raised): the reader
knows which from where the sūrahs open.

Output: web/js/quran-index.js and quran-data.js (window.QURAN), web/quran/pN.woff2 for the pages kept in the app, web/fonts/mushaf-*.woff2"""
import concurrent.futures as cf, hashlib, io, json, os, re, sys

from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import mushaf_ink as ink

SRC = os.path.join(ROOT, 'tools', 'src', 'mushaf')
FONTS = os.path.join(ROOT, 'build', 'mushaf')
KEPT = [1] + list(range(293, 305)) + list(range(582, 605))   # al-Fātiḥah, al-Kahf and juzʾ 30 are always there
UPEM = 2048
SIZE = 65.0             # the letter size on a page 975 wide
MEASURE = 894 / SIZE    # the measure of a line, in letter sizes
MEDAL = 60 / SIZE       # the place of a verse's medallion
SHORT = 14 / SIZE       # a line needing more space than this between words is a short one, and stands in the middle
NATURAL = -4.6 / SIZE   # the usual space between two words
LOOSE = -3 / SIZE       # beyond this the room goes to the medallions
CLEAR = 2.8             # the least height between the ink of two lines (0.3 px margin for font advance rounding)
# the word map has a word on the wrong line here; read on the printed page (tools/check_mushaf.py compares them all)
MOVED = {(443, '36:52', 11): 13, (177, '8:6', 10): 12}
SIGN = {(454, '38:24'): 12}      # a sajdah's sign that opens the line after its last word

# the names above the pages, with their vowels, as the Complex writes them after "sūrat" (its own sūrah-name glyphs)
HEADS = ("""الفَاتِحَةِ البَقَرَةِ آلِ_عِمْرَانَ النِّسَاءِ المَائِدَةِ الأَنْعَامِ الأَعْرَافِ الأَنْفَالِ التَّوْبَةِ يُونُسَ هُودٍ يُوسُفَ الرَّعْدِ إِبْرَاهِيمَ الحِجْرِ النَّحْلِ الإِسْرَاءِ الكَهْفِ مَرْيَمَ طه الأَنْبِيَاءِ الحَجِّ المُؤْمِنُونَ النُّورِ الفُرْقَانِ الشُّعَرَاءِ النَّمْلِ القَصَصِ العَنْكَبُوتِ الرُّومِ لُقْمَانَ السَّجْدَةِ الأَحْزَابِ سَبَإٍ فَاطِرٍ يسٓ الصَّافَّاتِ صٓ الزُّمَرِ غَافِرٍ فُصِّلَتْ الشُّورَىٰ الزُّخْرُفِ الدُّخَانِ الجَاثِيَةِ الأَحْقَافِ مُحَمَّدٍ الفَتْحِ الحُجُرَاتِ قٓ الذَّارِيَاتِ الطُّورِ النَّجْمِ القَمَرِ الرَّحْمَٰنِ الوَاقِعَةِ الحَدِيدِ المُجَادَلَةِ الحَشْرِ المُمْتَحَنَةِ الصَّفِّ الجُمُعَةِ المُنَافِقُونَ التَّغَابُنِ الطَّلَاقِ التَّحْرِيمِ المُلْكِ القَلَمِ الحَاقَّةِ المَعَارِجِ نُوحٍ الجِنِّ المُزَّمِّلِ المُدَّثِّرِ القِيَامَةِ الإِنْسَانِ المُرْسَلَاتِ النَّبَإِ النَّازِعَاتِ عَبَسَ التَّكْوِيرِ الِانْفِطَارِ المُطَفِّفِينَ الِانْشِقَاقِ البُرُوجِ الطَّارِقِ الأَعْلَىٰ الغَاشِيَةِ الفَجْرِ البَلَدِ الشَّمْسِ اللَّيْلِ الضُّحَىٰ الشَّرْحِ التِّينِ العَلَقِ القَدْرِ البَيِّنَةِ الزَّلْزَلَةِ العَادِيَاتِ القَارِعَةِ التَّكَاثُرِ العَصْرِ الهُمَزَةِ الفِيلِ قُرَيْشٍ المَاعُونِ الكَوْثَرِ الكَافِرُونَ النَّصْرِ المَسَدِ الإِخْلَاصِ الفَلَقِ النَّاسِ""").split()


def house(n):
    """the English names in the app's own letters: ḥ ṣ ṭ ḍ ʿ ʾ"""
    n = re.sub(r"^(\w+-)'", r'\1', n)      # the glottal stop that only opens a name after its article
    for a, b in (('ĥ', 'ḥ'), ('Ĥ', 'Ḥ'), ('ş', 'ṣ'), ('Ş', 'Ṣ'), ('ţ', 'ṭ'), ('Ţ', 'Ṭ'), ('đ', 'ḍ'), ('Đ', 'Ḍ'), ('`', 'ʿ'),
                 ("'", 'ʾ'), ('aá', 'ā'), ('á', 'ā')):
        n = n.replace(a, b)
    return {'An-Nisā': 'An-Nisāʾ', 'Al-Isrā': 'Al-Isrāʾ', 'Al-Anbyā': 'Al-Anbiyāʾ', 'Saba': 'Sabaʾ', 'An-Naba': 'An-Nabaʾ',
            'Al-Mujādila': 'Al-Mujādalah', 'Aṣ-Ṣaf': 'Aṣ-Ṣaff', 'Ash-Shuʿarā': 'Ash-Shuʿarāʾ', 'Yā-Sīn': 'Yā Sīn'}.get(n, n)


pages = json.load(io.open(os.path.join(SRC, 'pages.json'), encoding='utf-8'))
chapters = json.load(io.open(os.path.join(SRC, 'chapters.json'), encoding='utf-8'))
sums = json.load(open(os.path.join(SRC, 'fonts.json')))


def advances(p):
    f = TTFont(os.path.join(FONTS, 'p%d.woff2' % p), lazy=True)
    cmap, hm = f.getBestCmap(), f['hmtx']
    assert f['head'].unitsPerEm == UPEM, p
    return lambda s: sum(hm[cmap[ord(c)]][0] for c in s) / UPEM


def build():
    out_pages, out_glyphs, verses, rubs, juzs, sajdah = [], [], [], {}, {}, []
    for p in range(1, 605):
        adv, lines, glyphs = advances(p), {}, ''
        for v in pages[str(p)]:
            s, a = map(int, v['k'].split(':'))
            verses.append((s, a, p, v['w'][0][0]))
            if v['r'] not in rubs:
                rubs[v['r']] = [s, a, p, v['w'][0][0]]
            if v['j'] not in juzs:
                juzs[v['j']] = [s, a, p]
            star, bow = v['t'].startswith('۞'), '۩' in v['t']
            if bow:
                sajdah.append([s, a, p, v['w'][-1][0]])
            last = len(v['w']) - 2
            for i, (l, c, end) in enumerate(v['w']):
                l = MOVED.get((p, v['k'], i + 1), l)
                c = c.replace(' ', '')
                glyphs += c
                row = lines.setdefault(l, [])
                if end:
                    assert len(c) == 1, (p, v['k'])
                    row.append(('E', MEDAL))
                    continue
                if star and i == 0:
                    row.append(('*', adv(c[0])))
                    c = c[1:]
                tail = c[-1] if bow and i == last else ''
                if tail:
                    c = c[:-1]
                row.append((str(len(c)), adv(c)))
                if tail:
                    lines.setdefault(SIGN.get((p, v['k']), l), []).append(('S', adv(tail)))
        out_pages.append((p, lines, glyphs, [l for sura, v, q, l in verses if q == p and v == 1 and sura > 1 and sura != 9]))
        out_glyphs.append(glyphs)
    with cf.ProcessPoolExecutor(min(8, os.cpu_count() or 1)) as ex:
        out_pages = list(ex.map(set_page, out_pages, chunksize=8))
    return out_pages, out_glyphs, verses, rubs, juzs, sajdah


def set_page(job):
    """one page's lines, spaced so that they fill the measure as in print and no ink touches other ink"""
    p, lines, glyphs, opens = job
    code = {l: ''.join(k for k, _ in row) for l, row in lines.items()}
    if p < 3:
        return '|'.join(code.get(l, '') for l in range(1, 16))
    f, at, out = ink.font(p), 0, {}
    for l in range(1, 16):
        if l not in lines:
            continue
        pieces = []
        for k, w in lines[l]:
            n = 1 if k in 'E*S' else int(k)
            pieces.append((ink.SEAL, 60.0) if k == 'E' else (ink.word(f, glyphs[at:at + n]), w * SIZE))
            at += n
        words = sum(1 for a, b in zip(code[l], code[l][1:]) if a != 'E' and b != 'E')
        short = (MEASURE - sum(w for _, w in lines[l])) / max(1, words) > SHORT
        out[l] = ink.Line(code[l], pieces, short, NATURAL * SIZE, LOOSE * SIZE)
    # the lines that would touch are moved apart by the little they need, and the page keeps its middle
    down, shift = 0.0, {}
    prints = {l: x.ink() for l, x in out.items()}
    for l in range(2, 16):
        if l in out and l - 1 in out:
            down += max(0, CLEAR - ink.clear(prints[l - 1], prints[l]))
        shift[l] = down
    for l in out:
        out[l].dy = round(shift.get(l, 0) - down / 2, 1)
    # and a bismillāh stands clear of the tall letters under it
    for l in opens:
        if l in out and l - 1 not in out:
            # its middle stands 9.6 (at the head of a page) or 2 lower than a line would
            off = 165 + (l - 2) * 96.4 + (18 if l - 1 > 2 else 0) - (ink.LINE1 + (l - 2) * ink.PITCH)
            gap = ink.clear(ink.BIS, prints[l], ink.PITCH - off + out[l].dy)
            if gap < CLEAR:
                out[l].bis = round(gap - CLEAR, 1)
    packed = []
    for l in range(1, 16):
        if l not in out:
            nxt = out.get(l + 1)
            packed.append(('^%g' % nxt.bis) if nxt is not None and getattr(nxt, 'bis', 0) else '')
            continue
        x, m = out[l], lambda v: round(v / SIZE * 1000)
        extra = ['%d=%d' % (i, m(d)) for i, (d, side) in enumerate(zip(x.gaps, x.seal))
                 if m(d) != (m(x.e) if side else m(x.g))] + ['%d!' % i for i in x.dust]
        head = [m(x.g), m(x.e), x.dy, round(x.s * 1000) if x.s != 1 else 0]
        while len(head) > 1 and not head[-1]:
            head.pop()
        packed.append(('c' if x.mid else '') + ','.join('%g' % v for v in head) + ':' + code[l] + (';' + ' '.join(extra) if extra else ''))
    return '|'.join(packed)


def glyph_runs(all_glyphs):
    """every page font numbers its glyphs in the same order; only where a page differs is it written out"""
    longest = max(all_glyphs, key=len)
    odd = {i + 1: g for i, g in enumerate(all_glyphs) if not longest.startswith(g)}
    return longest, odd


def accessible():
    # Quran Foundation text_uthmani from the very same by_page response as
    # the printed glyphs. Never use the simplified search field as a reading.
    text = {}
    for p in range(1, 605):
        for v in pages[str(p)]:
            assert v['t'] and v['k'] not in text, (p, v['k'])
            text[v['k']] = v['t']
    expected = [str(c['id']) + ':' + str(n) for c in chapters for n in range(1, c['verses_count'] + 1)]
    assert list(text) == expected and len(text) == 6236
    path = os.path.join(ROOT, 'web', 'js', 'quran-text.js')
    with io.open(path, 'w', encoding='utf-8', newline='\n') as out:
        out.write('/* Generated by tools/build_quran.py from tools/src/mushaf/pages.json, text_uthmani. */\n')
        out.write('window.QURAN_TEXT=' + json.dumps(text, ensure_ascii=False, separators=(',', ':')) + ';\n')


def main():
    pg, glyphs, verses, rubs, juzs, sajdah = build()
    accessible()
    order, odd = glyph_runs(glyphs)
    assert len(verses) == 6236 and len(rubs) == 240 and len(juzs) == 30 and len(sajdah) == 15
    want = [(c['id'], n) for c in chapters for n in range(1, c['verses_count'] + 1)]
    assert [(s, a) for s, a, _, _ in verses] == want, 'a verse is missing or out of its place'
    data = {
        # name, Arabic name, revealed in Makkah, verses, bismillāh before it, page, the line its first verse stands on
        's': [[house(c['name_complex']), c['name_arabic'], 1 if c['revelation_place'] == 'makkah' else 0, c['verses_count'],
               1 if c['bismillah_pre'] else 0] + next([p, l] for s, a, p, l in verses if s == c['id'] and a == 1)
              + [HEADS[c['id'] - 1].replace('_', ' ')] for c in chapters],
        # the first verse of each juzʾ, and of each quarter of a ḥizb: sūrah, verse, page (and line)
        'j': [juzs[i] for i in range(1, 31)],
        'r': [rubs[i] for i in range(1, 241)],
        'b': sajdah,
        # the first verse of each page
        'p': [list(next((s, a) for s, a, q, _ in verses if q == p)) for p in range(1, 605)],
        'l': pg, 'o': order, 'x': odd, 'k': KEPT,
        'h': ''.join(sums[str(p)][1][:16] for p in range(1, 605)),
        'z': [sums[str(p)][0] for p in range(1, 605)],
        # where each verse's words and medallion stand on the two opening pages (tools/build_mushaf_titles.py)
        'a': json.load(open(os.path.join(ROOT, 'tools', 'src', 'mushaf', 'art.json'))),
    }
    # the places open with the app; the pages themselves come when the Qurʾān is opened
    size = 0
    for f, keys, form in (('quran-index.js', 'sjrbpkz', 'window.QURAN=%s;\n'), ('quran-data.js', 'loxha', 'Object.assign(window.QURAN,%s);\n')):
        js = '/* Generated by tools/build_quran.py from tools/src/mushaf. Do not edit. */\n' + form % json.dumps(
            {k: data[k] for k in keys}, ensure_ascii=False, separators=(',', ':'))
        io.open(os.path.join(ROOT, 'web', 'js', f), 'w', encoding='utf-8', newline='\n').write(js)
        size += len(js.encode('utf-8'))
    os.makedirs(os.path.join(ROOT, 'web', 'quran'), exist_ok=True)
    for p in KEPT:
        b = open(os.path.join(FONTS, 'p%d.woff2' % p), 'rb').read()
        assert hashlib.sha256(b).hexdigest() == sums[str(p)][1], p
        open(os.path.join(ROOT, 'web', 'quran', 'p%d.woff2' % p), 'wb').write(b)
    print('quran: 604 pages, 6236 verses, %d KB; %d pages kept in the app; %d pages number their glyphs their own way'
          % (size // 1024, len(KEPT), len(odd)))


if __name__ == '__main__':
    main()
