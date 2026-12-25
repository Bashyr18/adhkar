"""The grade of every narration behind the app's adhkār, kept offline so a weak one cannot slip in.
   PYTHONUTF8=1 python tools/fetch_grades.py
Reads web/js/data.js and writes tools/src/hadith/item-grades.json from fawazahmed0/hadith-api (the grades sunnah.com shows).
An item that names only its Ḥiṣn al-Muslim number is given the narration behind it in PRIMARY, and the words are compared:
a number whose hadith does not hold the dhikr is refused. tools/audit-religion.js reads the result."""
import concurrent.futures as cf, difflib, json, os, re, sys, urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'tools', 'src', 'hadith', 'item-grades.json')
API = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/%s-%s/%s.json'
PRIMARY = {
    'health': 'abudawud:5090', 'afiyah': 'abudawud:5074', 'knowledge': 'tirmidhi:3392', 'bismillah': 'abudawud:5088',
    'raditu': 'abudawud:5072', 'tahlil': 'abudawud:5077', 'morning:byyou': 'tirmidhi:3391', 'evening:byyou': 'tirmidhi:3391',
    'morning:beneficial': 'ibnmajah:925', 'r-moon': 'tirmidhi:3451',
}
bare = lambda t: re.sub('[^ء-ي]', '', re.sub('[ً-ٰٟـ]', '', t).translate(str.maketrans('ٱأإآىة', 'اااايه')))


def get(lang, ref):
    book, n = ref.split(':')
    req = urllib.request.Request(API % (lang, book, n), headers={'User-Agent': 'curl/8.0'})
    return json.load(urllib.request.urlopen(req, timeout=20))['hadiths'][0]


src = open(os.path.join(ROOT, 'web', 'js', 'data.js'), encoding='utf-8').read()
items = json.loads(src.split('window.DATA=', 1)[1].strip().rstrip(';'))['items']
want = {}
for uid, it in items.items():
    refs = [r['u'].split('.com/')[1] for r in it['refs']]
    if any(re.match(r'(bukhari|muslim):', r) for r in refs) or any('quran.com' in r['u'] for r in it['refs']):
        continue
    want[uid] = [r for r in refs if re.match(r'(abudawud|tirmidhi|nasai|ibnmajah):\d', r)] or [PRIMARY[u] for u in [uid] if u in PRIMARY]
refs = sorted({r for l in want.values() for r in l})
with cf.ThreadPoolExecutor(8) as p:
    en, ar = dict(zip(refs, p.map(lambda r: get('eng', r), refs))), dict(zip(refs, p.map(lambda r: get('ara', r), refs)))
out, bad = {}, []
for uid, l in want.items():
    row = {}
    for r in l:
        a, b = bare(items[uid]['ar']), bare(ar[r]['text'])
        held = sum(m.size for m in difflib.SequenceMatcher(None, a, b, False).get_matching_blocks() if m.size > 3) / len(a)
        row[r] = {'words': round(held, 2), 'grades': {g['name']: g['grade'] for g in en[r].get('grades', [])}}
        if held < .6: bad.append((uid, r, round(held, 2)))
    out[uid] = row
json.dump(out, open(OUT, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1, sort_keys=True)
print(len(out), 'items,', len(refs), 'narrations; no numbered narration:', [u for u, r in out.items() if not r])
print('words not found in the narration:', bad)
for uid, row in out.items():
    if row and not any(re.search('sahih|hasan', x['grades'].get('Al-Albani', ''), re.I) for x in row.values()): print('CHECK', uid, row)
sys.exit(1 if bad else 0)
