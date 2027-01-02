"""Release web bundle: minified core app.js + app.css plus route-level lazy chunks, fonts preloaded.
Usage: python tools/bundle.py <web dir> <out dir>
The dev page (web/index.html) keeps its separate files; release builds split heavy secondary routes into
on-demand chunks so phones parse ~40% less JS/CSS at cold start."""
import json, os, re, sys, shutil, subprocess

WEB, OUT = sys.argv[1], sys.argv[2]
VERSION = sys.argv[3] if len(sys.argv) > 3 else 'dev'
ROOT = os.path.dirname(os.path.abspath(__file__))
ESB = os.path.join(ROOT, '.node', 'node_modules', '.bin', 'esbuild' + ('.cmd' if os.name == 'nt' else ''))
PRELOAD = ['fonts/Quicksand-400-700-latin.woff2', 'fonts/Amiri-400-arabic.woff2']

# Secondary routes and desktop-only code split out of cold-start app.js/app.css.
# Dev mode (web/index.html) and jsdom smoke tests still load everything eagerly.
CHUNKS = {
    'quran': ['quran.css', 'js/quran-data.js', 'js/mushaf.js', 'js/hifz.js', 'js/v-quran.js', 'js/ink.js', 'js/v-quran-home.js', 'js/v-hifz.js', 'js/tajwid.js', 'js/v-tajwid.js'],
    'quran-text': ['js/quran-text.js'],
    'quran-en': ['js/quran-en.js'],
    'quran-find': ['js/quran-find.js'],
    'quran-cuts': ['js/quran-cuts.js'],
    'learn': ['js/v-learn.js', 'js/v-purity.js', 'js/quiz.js'],
    'notebook': ['notebook.css', 'js/v-notebook.js'],
    'insights': ['js/charts.js', 'js/v-insights.js'],
    'guide': ['js/v-guide.js', 'js/answers.js', 'js/v-answers.js'],
    'print': ['print.css', 'js/print.js'],
    'wall': ['wall.css', 'js/v-wall.js'],
    'will': ['will.css', 'js/currency.js', 'js/mirath.js', 'js/v-farz.js', 'js/v-will.js'],
    'desk': ['desk.css', 'js/desk.js', 'js/pill.js'],
}
LAZY_FILES = {p for files in CHUNKS.values() for p in files}

html = open(os.path.join(WEB, 'index.html'), encoding='utf-8').read()
scripts = re.findall(r'<script src="([^"]+)"></script>', html)
styles = re.findall(r'<link rel="stylesheet" href="([^"]+)">', html)
if len(scripts) < 40 or len(styles) < 8:
    sys.exit('bundle: web/index.html is not written as this script reads it (one plain <script> or <link> to a line)')


def esbuild(src, loader):
    r = subprocess.run([ESB, '--loader=' + loader, '--minify', '--target=es2017', '--supported:bigint=true', '--charset=utf8', '--legal-comments=none'],
                       input=src.encode('utf-8'), capture_output=True)
    if r.returncode:
        sys.exit(r.stderr.decode('utf-8', 'replace'))
    return r.stdout.decode('utf-8')


def read(p):
    return open(os.path.join(WEB, p), encoding='utf-8').read()


os.makedirs(OUT, exist_ok=True)
manifest = {}
lazy_bytes = 0
for name, files in CHUNKS.items():
    out_files = []
    c_styles = [p for p in styles if p in files]
    c_scripts = [p for p in scripts if p in files] + [p for p in files if p.endswith('.js') and p not in scripts]   # some are only ever fetched
    if c_styles:
        c_css = esbuild('\n'.join(read(p) for p in c_styles), 'css')
        fn = 'chunk-%s.css' % name
        open(os.path.join(OUT, fn), 'w', encoding='utf-8').write(c_css)
        out_files.append(fn)
        lazy_bytes += len(c_css.encode('utf-8'))
    if c_scripts:
        c_js = esbuild(';\n'.join(read(p) for p in c_scripts), 'js')
        fn = 'chunk-%s.js' % name
        open(os.path.join(OUT, fn), 'w', encoding='utf-8').write(c_js)
        out_files.append(fn)
        lazy_bytes += len(c_js.encode('utf-8'))
    if out_files:
        manifest[name] = out_files

core_scripts = [p for p in scripts if p not in LAZY_FILES]
core_styles = [p for p in styles if p not in LAZY_FILES]

# each file is its own IIFE or global assignment, so plain concatenation keeps document order and behaviour
preamble = 'window.APP_VERSION=%s;window.ADHKAR_CHUNKS=%s;' % (json.dumps(VERSION), json.dumps(manifest, separators=(',', ':')))
js = preamble + esbuild(';\n'.join(read(p) for p in core_scripts), 'js')
css = esbuild('\n'.join(read(p) for p in core_styles), 'css')
open(os.path.join(OUT, 'app.js'), 'w', encoding='utf-8').write(js)
open(os.path.join(OUT, 'app.css'), 'w', encoding='utf-8').write(css)
shutil.copytree(os.path.join(WEB, 'fonts'), os.path.join(OUT, 'fonts'), dirs_exist_ok=True)
shutil.copy(os.path.join(WEB, 'icon.svg'), OUT)
shutil.copy(os.path.join(WEB, 'cities-extra.js'), OUT)
shutil.copytree(os.path.join(WEB, 'img'), os.path.join(OUT, 'img'), dirs_exist_ok=True)   # Ṣalāh guide postures
shutil.copytree(os.path.join(WEB, 'quran'), os.path.join(OUT, 'quran'), dirs_exist_ok=True)   # the pages of the muṣḥaf kept in the app
if os.path.isdir(os.path.join(WEB, 'audio')):   # your own recordings for adhkār without a verified one
    shutil.copytree(os.path.join(WEB, 'audio'), os.path.join(OUT, 'audio'), dirs_exist_ok=True)

head = ''.join('<link rel="preload" href="%s" as="font" type="font/woff2" crossorigin>\n' % f for f in PRELOAD)
html = re.sub(r'(<link rel="stylesheet" href="[^"]+">\n)+', head + '<link rel="stylesheet" href="app.css">\n', html)
html = re.sub(r'(<script src="[^"]+"></script>\n)+', '<script src="app.js"></script>\n', html)
# a page packed wrong still opens, without its dress and with its script many times over: stop here instead
if html.count('<script ') != 1 or html.count('rel="stylesheet"') != 1:
    sys.exit('bundle: index.html must come out with one script and one stylesheet')
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(html)
before = sum(os.path.getsize(os.path.join(WEB, p)) for p in scripts + styles)
core_bytes = len(js.encode('utf-8')) + len(css.encode('utf-8'))
print('bundle: %d files, %d KB -> %d KB core + %d KB lazy (%d chunks)' % (
    len(scripts) + len(styles), before // 1024, core_bytes // 1024, lazy_bytes // 1024, len(manifest)
))
