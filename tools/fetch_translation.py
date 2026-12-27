"""One-off: The Clear Quran (Dr. Mustafa Khattab, Quran.com resource 131) for every verse, verbatim, into
tools/src/mushaf/clear-quran.json, the way tools/fetch_clearquran.py took the verses the adhkār use. Used with permission;
the app is free. Footnote markers are removed when the app's file is built (tools/build_quran.py), nothing else."""
import concurrent.futures as cf, json, os, re, time, urllib.request

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'mushaf')
OUT = os.path.join(SRC, 'clear-quran.json')
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36'


def take(s, a, z):
    url = 'https://quran.com/en/%d/%s?translations=131' % (s, a if a == z else '%d-%d' % (a, z))
    for i in range(4):
        try:
            html = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60).read().decode('utf-8')
            data = json.loads(re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', html, re.S).group(1))
            break
        except Exception:
            if i == 3:
                return {}
            time.sleep(3 + 4 * i)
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
    return found


if __name__ == '__main__':
    ch = json.load(open(os.path.join(SRC, 'chapters.json'), encoding='utf-8'))
    have = json.load(open(OUT, encoding='utf-8')) if os.path.exists(OUT) else {}
    every = ['%d:%d' % (c['id'], n) for c in ch for n in range(1, c['verses_count'] + 1)]
    for step in (10, 5, 1):
        jobs = []
        for c in ch:
            for a in range(1, c['verses_count'] + 1, step):
                z = min(a + step - 1, c['verses_count'])
                if any('%d:%d' % (c['id'], n) not in have for n in range(a, z + 1)):
                    jobs.append((c['id'], a, z))
        with cf.ThreadPoolExecutor(4) as ex:
            for i, got in enumerate(ex.map(lambda j: take(*j), jobs)):
                have.update(got)
                if i % 60 == 59:
                    json.dump(have, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
                    print(step, i + 1, len(jobs), len(have), flush=True)
        json.dump({k: have[k] for k in every if k in have}, open(OUT, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=0)
    missing = [k for k in every if k not in have]
    print('The Clear Quran:', len(every) - len(missing), 'verses; missing', missing[:20])
