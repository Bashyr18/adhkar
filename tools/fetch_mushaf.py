"""One-off fetch of the whole Madinah muṣḥaf (King Fahd Complex, 1405 setting: 604 pages of 15 lines), approved by the owner on
2026-12-27. It is the source al-Kahf already uses (tools/fetch_friday.py), kept exactly as served:

  tools/src/mushaf/pages.json     every page: its verses, and every word with its line and its glyph in the page's font
  tools/src/mushaf/chapters.json  the 114 sūrahs: names, place of revelation, verses, pages
  build/mushaf/pN.woff2           the page fonts (about 49 MB, not kept in the repository; their SHA-256 are, in fonts.json)

    python -I tools/fetch_mushaf.py            what is missing
    python -I tools/fetch_mushaf.py check      compares the fonts here with the sums on file"""
import concurrent.futures as cf, hashlib, json, os, sys, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tools', 'src', 'mushaf')
FONTS = os.path.join(ROOT, 'build', 'mushaf')
API = 'https://api.quran.com/api/v4/'
FONT = 'https://verses.quran.foundation/fonts/quran/hafs/v1/woff2/p%d.woff2'
PAGE = API + ('verses/by_page/%d?words=true&mushaf=2&per_page=50&fields=text_uthmani,text_imlaei_simple,juz_number,'
              'rub_el_hizb_number,ruku_number,sajdah_number&word_fields=code_v1,v1_page,line_v1,char_type_name')


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Accept': '*/*'})
    for i in range(4):
        try:
            return urllib.request.urlopen(req, timeout=60).read()
        except Exception:
            if i == 3:
                raise
            time.sleep(2 + 3 * i)


def page(p):
    d = json.loads(get(PAGE % p))
    assert d['pagination']['total_pages'] == 1, p
    out = []
    for v in d['verses']:
        assert v['page_number'] == p, (p, v['verse_key'])
        ws = []
        for w in v['words']:
            assert w['v1_page'] == p, (p, v['verse_key'])
            ws.append([w['line_v1'], w['code_v1'], 1 if w['char_type_name'] == 'end' else 0])
        out.append({'k': v['verse_key'], 't': v['text_uthmani'], 's': v['text_imlaei_simple'], 'j': v['juz_number'],
                    'r': v['rub_el_hizb_number'], 'u': v['ruku_number'], 'sj': v['sajdah_number'] or 0, 'w': ws})
    return p, out


def font(p):
    f = os.path.join(FONTS, 'p%d.woff2' % p)
    if not os.path.exists(f):
        b = get(FONT % p)
        assert b[:4] == b'wOF2', p
        open(f, 'wb').write(b)
    b = open(f, 'rb').read()
    return p, len(b), hashlib.sha256(b).hexdigest()


if __name__ == '__main__':
    os.makedirs(SRC, exist_ok=True)
    os.makedirs(FONTS, exist_ok=True)
    sums = os.path.join(SRC, 'fonts.json')
    if sys.argv[1:] != ['check']:
        f = os.path.join(SRC, 'chapters.json')
        if not os.path.exists(f):
            en, ar = (json.loads(get(API + 'chapters?language=' + l))['chapters'] for l in ('en', 'ar'))
            assert len(en) == len(ar) == 114
            json.dump(en, open(f, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=0)
        f = os.path.join(SRC, 'pages.json')
        have = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
        with cf.ThreadPoolExecutor(6) as ex:
            for p, v in ex.map(page, [p for p in range(1, 605) if str(p) not in have]):
                have[str(p)] = v
        json.dump({str(p): have[str(p)] for p in range(1, 605)}, open(f, 'w', encoding='utf-8', newline='\n'),
                  ensure_ascii=False, separators=(',', ':'))
        print('pages:', len(have), 'verses:', sum(len(v) for v in have.values()))
    with cf.ThreadPoolExecutor(6) as ex:
        got = list(ex.map(font, range(1, 605)))
    total = sum(n for _, n, _ in got)
    if os.path.exists(sums):
        old = json.load(open(sums))
        assert old == {str(p): [n, h] for p, n, h in got}, 'a page font is not the one on file'
        print('fonts: 604, as on file,', total // 1048576, 'MB')
    else:
        json.dump({str(p): [n, h] for p, n, h in got}, open(sums, 'w', newline='\n'), indent=0)
        print('fonts: 604,', total // 1048576, 'MB, sums written')
