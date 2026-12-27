"""The whole Madinah muṣḥaf for the reader: 604 pages of 15 lines, as the King Fahd Complex set them (1405).

Nothing is retyped. The words are glyphs of the Complex's own page fonts and stand on the lines it gave them
(tools/src/mushaf, from tools/fetch_mushaf.py). This script only packs that map and works out the one space each line
needs so that it fills the page's measure, as in print. The app draws the page from it (web/js/mushaf.js).

A line is a string, read right to left as the line is: a digit is a word of that many glyphs, E closes a verse, * is
the star that opens a quarter of a ḥizb, and S the sign of a sajdah. A line may begin with its space in thousandths of
the letter size and a colon (and, after a comma, the room on each side of a medallion); "c" there means the line stands in the middle. An empty line is a banner or a bismillāh:
the reader knows which from where the sūrahs open.

Output: web/js/quran-data.js (window.QURAN), web/quran/pN.woff2 for the pages kept in the app, web/fonts/mushaf-*.woff2"""
import hashlib, io, json, os, re, shutil, subprocess, sys

from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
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
        packed = []
        for l in range(1, 16):
            row = lines.get(l)
            if not row:
                packed.append('')
                continue
            code = ''.join(k for k, _ in row)
            if p < 3:
                packed.append(code)
                continue
            gaps = sum(1 for (x, _), (y, _) in zip(row, row[1:]) if x != 'E' and y != 'E')
            need = (MEASURE - sum(w for _, w in row)) / max(1, gaps)
            if need > SHORT:
                packed.append('c%d:%s' % (round(NATURAL * 1000), code))
                continue
            # room to spare goes round the medallions; the words keep to their usual space
            sides = sum((x == 'E') + (y == 'E') for (x, _), (y, _) in zip(row, row[1:]))
            if need > LOOSE and sides:
                left = MEASURE - sum(w for _, w in row) - gaps * LOOSE
                packed.append('%d,%d:%s' % (round(LOOSE * 1000), round(left / sides * 1000), code))
            else:
                packed.append('%d:%s' % (round(need * 1000), code))
        out_pages.append('|'.join(packed))
        out_glyphs.append(glyphs)
    return out_pages, out_glyphs, verses, rubs, juzs, sajdah


def glyph_runs(all_glyphs):
    """every page font numbers its glyphs in the same order; only where a page differs is it written out"""
    longest = max(all_glyphs, key=len)
    odd = {i + 1: g for i, g in enumerate(all_glyphs) if not longest.startswith(g)}
    return longest, odd


def main():
    pg, glyphs, verses, rubs, juzs, sajdah = build()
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
    }
    js = ('/* Generated by tools/build_quran.py from tools/src/mushaf. Do not edit. */\nwindow.QURAN='
          + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    io.open(os.path.join(ROOT, 'web', 'js', 'quran-data.js'), 'w', encoding='utf-8', newline='\n').write(js)
    os.makedirs(os.path.join(ROOT, 'web', 'quran'), exist_ok=True)
    for p in KEPT:
        b = open(os.path.join(FONTS, 'p%d.woff2' % p), 'rb').read()
        assert hashlib.sha256(b).hexdigest() == sums[str(p)][1], p
        open(os.path.join(ROOT, 'web', 'quran', 'p%d.woff2' % p), 'wb').write(b)
    print('quran: 604 pages, 6236 verses, %d KB; %d pages kept in the app; %d pages number their glyphs their own way'
          % (len(js.encode('utf-8')) // 1024, len(KEPT), len(odd)))


if __name__ == '__main__':
    main()
