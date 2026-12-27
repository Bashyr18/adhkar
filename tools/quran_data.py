"""window.QURAN as the app has it: web/js/quran-index.js (the places) and web/js/quran-data.js (the pages), read together."""
import io, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load():
    out = {}
    for f in ('quran-index.js', 'quran-data.js'):
        s = io.open(os.path.join(ROOT, 'web', 'js', f), encoding='utf-8').read()
        out.update(json.loads(s[s.index('{', s.index('QURAN')):s.rindex('}') + 1]))
    return out
