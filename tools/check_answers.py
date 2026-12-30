"""Opens every page the fiqh answers cite and finds the quoted words on it: python tools/check_answers.py [file.json ...]
Without files it reads tools/src/answers/*.json. What was read is kept in build/answer-pages, so a second run asks for nothing
twice. A source that cannot be opened, or does not hold its quote, is listed and fails the run: it is then read by a person,
corrected, or taken out. This proves that the words are there; whether they mean what the answer says is still to be read."""
import concurrent.futures as cf, glob, hashlib, html, json, os, re, sys, unicodedata, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEEP = os.path.join(ROOT, 'build', 'answer-pages')
ALLOWED = ('islamqa.info', 'binbaz.org.sa', 'binothaimeen.net', 'alifta.gov.sa', 'alifta.net', 'iifa-aifi.org', 'islamweb.net',
           'dorar.net', 'shamela.ws', 'sunnah.com', 'quran.com')
os.makedirs(KEEP, exist_ok=True)


def page(url):
    f = os.path.join(KEEP, hashlib.sha1(url.encode()).hexdigest() + '.html')
    if os.path.exists(f):
        return open(f, encoding='utf-8').read()
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) source check', 'Accept-Language': 'ar,en'})
    with urllib.request.urlopen(req, timeout=25) as r:
        t = r.read().decode(r.headers.get_content_charset() or 'utf-8', 'replace')
    open(f, 'w', encoding='utf-8').write(t)
    return t


def plain(t):
    """letters and digits alone: no ḥarakāt, no punctuation, one form of alif, yāʾ and tāʾ"""
    t = html.unescape(re.sub(r'<(script|style)\b.*?</\1>', ' ', t, flags=re.S | re.I))
    t = re.sub(r'\\u([0-9a-fA-F]{4})', lambda m: chr(int(m[1], 16)), re.sub(r'<[^>]+>', ' ', t))
    t = ''.join(c for c in unicodedata.normalize('NFKD', t) if not unicodedata.combining(c)).lower()
    t = t.translate(str.maketrans('أإآٱىة', 'اااايه')).replace('ـ', '')
    return re.sub(r'[^0-9a-zء-ي]+', '', t)


def pieces(q):
    """a quote may leave something out: each part of it is looked for"""
    q = re.sub(r'^\s*\[(.*)\]\s*$', r'\1', q or '', flags=re.S)   # a heading printed in brackets
    return [p for p in (plain(x) for x in re.split(r'\.\.\.|…|\[[^\]]*\]', q or '')) if len(p) > 11]


def walk(x, path=''):
    if isinstance(x, dict):
        if x.get('url_en') or x.get('url_ar') or x.get('source_url'):
            yield path + '/' + str(x.get('id', '')), x
        for k, v in x.items():
            yield from walk(v, path + ('/' + str(x['id']) if x.get('id') and k != 'id' else ''))
    elif isinstance(x, list):
        for v in x:
            yield from walk(v, path)


def look(job):
    where, s = job
    urls = [u for u in (s.get('url_ar'), s.get('url_en'), s.get('source_url')) if u]
    said, held = [], None
    for u in urls:
        host = re.sub(r'^www\.', '', re.sub(r'^https?://([^/]+).*', r'\1', u))
        if not any(host == a or host.endswith('.' + a) for a in ALLOWED):
            said.append('NOT ALLOWED ' + u)
            continue
        try:
            t = page(u)
        except Exception as e:
            said.append('NOT OPENED %s (%s)' % (u, str(e)[:60]))
            continue
        raw = re.sub(r'<(script|style)\b.*?</\1>', ' ', t, flags=re.S | re.I)
        both = plain(raw) + '|' + plain(re.sub(r'</?script[^>]*>', ' ', t))
        need = pieces(s.get('quote'))
        if need and held is not True:
            held = all(p in both for p in need)
    if s.get('quote') and held is False:
        said.append('QUOTE NOT FOUND ' + ' '.join(urls) + ' :: ' + s['quote'][:110])
    if 'quote' in s and not pieces(s.get('quote')):
        said.append('NO QUOTE ' + ' '.join(urls))
    return where, said


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    files = sys.argv[1:] or sorted(glob.glob(os.path.join(ROOT, 'tools/src/answers/*.json')))
    jobs = [j for f in files for j in walk(json.load(open(f, encoding='utf-8')))]
    bad = 0
    with cf.ThreadPoolExecutor(6) as ex:
        for where, said in ex.map(look, jobs):
            for x in said:
                bad += 1
                print(where, x)
    print('answers: %d sources read, %d to look at' % (len(jobs), bad))
    sys.exit(1 if bad else 0)
