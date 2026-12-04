"""One-off fetch for Friday and Sūrat al-Kahf, approved by the owner on 2026-11-13. Everything lands in tools/src exactly as served;
the build scripts read it from there.

  - Sūrat al-Kahf on Madani pages 293-304, page by page: the Uthmani text, and every word with its page, line and glyph
    code in the King Fahd Complex 15-line layout Quran.com calls v1 (api.quran.com v4, line_v1 and code_v1). Page 293
    opens with al-Isrāʾ 105-111, so those verses come too: the page is kept whole, as printed
  - The Clear Quran (Dr Mustafa Khattab) for 18:1-110, verbatim, as tools/fetch_clearquran.py does (used with permission)
  - The King Fahd Complex Madani mushaf page fonts for that layout (QCF v1) for pages 293-304, in tools/src/mushaf-v1:
    tools/build_kahf.py measures each word's width with them to place it on the page images; the app does not ship them
  - Friday narrations from fawazahmed0/hadith-api: Abū Dāwūd 1047, al-Bukhārī 880, 881, 891 and 934

    python -I tools/fetch_friday.py            everything
    python -I tools/fetch_friday.py mushaf     only the al-Kahf pages and their fonts (changed to the v1 layout on 2026-12-04)"""
import json, os, re, sys, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tools', 'src')
FONTS = os.path.join(ROOT, 'tools', 'src', 'mushaf-v1')
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36'


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': '*/*'})
    for i in range(3):
        try:
            return urllib.request.urlopen(req, timeout=60).read()
        except Exception as e:
            if i == 2:
                raise
            time.sleep(2)


PAGES = range(293, 305)


def kahf():
    out = {'chapter': 18, 'source': 'api.quran.com v4, King Fahd Complex Madani 15-line layout v1 (line_v1, code_v1)', 'pages': []}
    for p in PAGES:
        u = ('https://api.quran.com/api/v4/verses/by_page/%d?words=true&mushaf=2&per_page=50'
             '&fields=text_uthmani,juz_number,rub_el_hizb_number,sajdah_number'
             '&word_fields=text_uthmani,code_v1,v1_page,line_v1,char_type_name' % p)
        d = json.loads(get(u))
        vs = []
        for v in d['verses']:
            ws = [{'c': w['code_v1'], 'l': w['line_v1'], 't': w.get('text_uthmani') or '', 'k': w['char_type_name']}
                  for w in v['words']]
            assert all(w['v1_page'] == p for w in v['words']), (p, v['verse_key'])
            vs.append({'key': v['verse_key'], 'n': v['verse_number'], 'text': v['text_uthmani'], 'juz': v['juz_number'],
                       'rub': v['rub_el_hizb_number'], 'words': ws})
        out['pages'].append({'p': p, 'verses': vs})
    kahf = [v for pg in out['pages'] for v in pg['verses'] if v['key'].startswith('18:')]
    assert [v['n'] for v in kahf] == list(range(1, 111)), 'al-Kahf is not whole'
    json.dump(out, open(os.path.join(SRC, 'quran-18-mushaf.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print('al-Kahf: 110 verses on Madani pages 293 to 304 (v1 layout)')
    return list(PAGES)


def clear_quran():
    html = get('https://quran.com/en/18/1-110?translations=131').decode('utf-8')
    data = json.loads(re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', html, re.S).group(1))
    found = {}

    def walk(o):
        if isinstance(o, dict):
            if 'verseKey' in o and isinstance(o.get('translations'), list):
                for t in o['translations']:
                    if t.get('resourceId') == 131:
                        found[o['verseKey']] = t['text']
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk(data)
    # the page may hold only the first verses; fetch the rest in ranges
    for a in range(1, 111, 10):
        if all(('18:%d' % n) in found for n in range(a, min(a + 10, 111))):
            continue
        h = get('https://quran.com/en/18/%d-%d?translations=131' % (a, min(a + 9, 110))).decode('utf-8')
        walk(json.loads(re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', h, re.S).group(1)))
    # a range page renders only some of its verses: the rest one verse at a time
    for n in [n for n in range(1, 111) if ('18:%d' % n) not in found]:
        h = get('https://quran.com/en/18/%d?translations=131' % n).decode('utf-8')
        walk(json.loads(re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', h, re.S).group(1)))
        time.sleep(0.3)
    missing = [n for n in range(1, 111) if ('18:%d' % n) not in found]
    assert not missing, missing
    found = {k: v for k, v in found.items() if k.startswith('18:')}
    json.dump(found, open(os.path.join(SRC, 'quran-18-translation.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print('The Clear Quran: 110 verses')


def fonts(pages):
    os.makedirs(FONTS, exist_ok=True)
    total = 0
    for p in pages:
        b = get('https://verses.quran.foundation/fonts/quran/hafs/v1/woff2/p%d.woff2' % p)
        assert b[:4] == b'wOF2', p
        open(os.path.join(FONTS, 'p%d.woff2' % p), 'wb').write(b)
        total += len(b)
    print('mushaf fonts:', len(pages), 'pages,', total // 1024, 'KB')


def hadith():
    d = os.path.join(SRC, 'hadith')
    for book, n in [('abudawud', 1047), ('bukhari', 880), ('bukhari', 881), ('bukhari', 891), ('bukhari', 934)]:
        for lang in ('ara', 'eng'):
            b = get('https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/%s-%s/%d.json' % (lang, book, n))
            json.loads(b)
            open(os.path.join(d, '%s-%s-%d.json' % (lang, book, n)), 'wb').write(b)
    print('hadith: 5 narrations, Arabic and English')


if __name__ == '__main__':
    pages = kahf()
    fonts(pages)
    if sys.argv[1:] != ['mushaf']:
        clear_quran()
        hadith()
