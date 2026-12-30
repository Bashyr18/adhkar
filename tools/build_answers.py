"""The Fiqh answers: python tools/build_answers.py
Reads tools/src/answers/*.json (each answer with who holds what, its narrations and its sources with the quoted words) and
writes web/js/answers.js (window.ANSWERS), without the quotes. Nothing is written here: a missing language, a source without
a page, a narration the app does not carry or a principle that does not exist stops the build.
tools/check_answers.py opens every page and finds the quotes on it."""
import glob, json, os, re, sys
from urllib.parse import unquote, quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tools', 'src', 'answers')
OUT = os.path.join(ROOT, 'web', 'js', 'answers.js')
TOPICS = ('wudu', 'ghusl', 'fast', 'prayer', 'sisters', 'festivals')
VERDICTS = ('breaks', 'does_not', 'needed', 'not_needed', 'allowed', 'not_allowed', 'disliked', 'recommended', 'differ', 'depends')
# as v-answers.js names them
GROUPS = ('body', 'sleep', 'food', 'mouth', 'touch', 'intimacy', 'health', 'care', 'water', 'doubt', 'time', 'worship', 'fasts', 'cycle', 'travel', 'manners',
          'greeting', 'joining', 'gifts', 'kindness', 'home', 'other')
HOSTS = ('islamqa.info', 'binbaz.org.sa', 'binothaimeen.net', 'alifta.gov.sa', 'alifta.net', 'iifa-aifi.org', 'islamweb.net',
         'dorar.net', 'shamela.ws', 'sunnah.com', 'quran.com')
AR = re.compile('[\u0600-\u06ff]')
bad = []


def need(ok, where, what):
    if not ok:
        bad.append(where + ': ' + what)


def pair(x, where, longest=0):
    """[English, Arabic]: both there, each in its own letters"""
    if not (isinstance(x, list) and len(x) == 2 and all(isinstance(t, str) and t.strip() for t in x)):
        need(False, where, 'needs English and Arabic')
        return ['', '']
    need(AR.search(x[1]), where, 'no Arabic in the Arabic')
    need(not AR.search(re.sub('\u0631\u0636\u064a \u0627\u0644\u0644\u0647 \u0639\u0646\\S*', '', x[0])), where, 'Arabic in the English: ' + x[0][:60])
    need(not longest or len(x[0].split()) <= longest, where, '%d words, %d at most' % (len(x[0].split()), longest))
    return [t.strip() for t in x]


def link(u, where):
    """kept in readable letters, and written as an address again when it is opened"""
    host = re.sub(r'^https?://(www\.)?([^/]+).*', r'\2', u)
    need(any(host == h or host.endswith('.' + h) for h in HOSTS), where, 'not one of our sources: ' + u)
    m = re.match(r'https://islamqa\.info/(en|ar)/answers/(\d+)', u)
    if m:
        return int(m[2])
    r = unquote(u)
    if quote(r, safe="/:?=&%#,;+~@!$'()*") != u.replace("'", "'"):
        return u
    return r


def sources(rows, where):
    need(rows, where, 'no source')
    out = []
    for s in rows or []:
        en, ar = s.get('url_en'), s.get('url_ar')
        need(en or ar, where, 'a source without a page')
        need(s.get('quote'), where, 'a source without its words')
        a, e = ar and link(ar, where), en and link(en, where)
        out.append([pair(s['who'], where + ' who'), pair(s['book'], where + ' book') if s.get('book') else 0, a or 0, 1 if e and e == a else e or 0])
    return out


def main():
    had = json.loads(re.sub(r'^.*?window\.HADITH=', '', open(os.path.join(ROOT, 'web', 'js', 'hadith.js'), encoding='utf-8').read(), flags=re.S).strip().rstrip(';'))
    items, rules, seen = [], [], set()
    files = sorted(glob.glob(os.path.join(SRC, '*.json')))
    data = {os.path.basename(f)[:-5]: json.load(open(f, encoding='utf-8')) for f in files}
    names = {p['id'] for p in data.get('principles', [])}
    for f, rows in data.items():
        for x in rows:
            w = f + '/' + x.get('id', '?')
            need(re.fullmatch(r'[a-z0-9-]+', x.get('id', '')), w, 'id')
            need(x['id'] not in seen, w, 'twice')
            seen.add(x['id'])
            for h in x.get('hadith', []):
                need(h in had, w, 'narration not in the app: ' + h)
            if f == 'principles':
                rules.append({'id': x['id'], 'n': pair(x['name'], w, 9), 'w': pair(x['plain'], w, 40), 'e': pair(x['example'], w) if x.get('example') else 0,
                              'h': x.get('hadith', []), 'v': x.get('quran', []), 's': sources(x.get('sources'), w)})
                continue
            need(x.get('topics') and all(t in TOPICS for t in x['topics']), w, 'topic')
            need(x.get('answer') in VERDICTS, w, 'answer ' + str(x.get('answer')))
            need(x.get('answer') != 'differ' or len(x.get('views', [])) > 1, w, 'a difference with no views')
            for p in x.get('principles', []):
                need(p in names, w, 'no such principle: ' + p)
            y = {'id': x['id'], 't': x['topics'], 'a': x['answer'], 'q': pair(x['q'], w, 11), 'w': pair(x['why'], w, 32), 's': sources(x.get('sources'), w)}
            need(x.get('group') in GROUPS, w, 'group ' + str(x.get('group')))
            y['g'] = x.get('group')
            if x.get('also'):
                y['m'] = pair(x['also'], w, 34)
            if x.get('views'):
                y['d'] = [[pair(v['view'], w + ' view', 26), pair(v['who'], w + ' who'), v['tone']] for v in x['views'] if v.get('tone') in ('no', 'ok', 'mid') or need(0, w, 'a view without its tone')]
            if x.get('reason'):
                y['r'] = pair(x['reason'], w, 40)
            for k, s in (('hadith', 'h'), ('quran', 'v'), ('principles', 'p')):
                if x.get(k):
                    y[s] = x[k]
            y['k'] = ' '.join(x['search']) if isinstance(x.get('search'), list) else x.get('search', '')
            items.append(y)
    if bad:
        print('\n'.join(bad))
        sys.exit('answers: %d to put right' % len(bad))
    js = '/* Fiqh answers, from tools/src/answers. Built by tools/build_answers.py: do not edit here. */\nwindow.ANSWERS=' + \
        json.dumps({'items': items, 'rules': rules}, ensure_ascii=False, separators=(',', ':')) + ';\n'
    open(OUT, 'w', encoding='utf-8', newline='\n').write(js)
    print('answers: %d, principles: %d, %d KB' % (len(items), len(rules), len(js.encode()) // 1024))


if __name__ == '__main__':
    main()
