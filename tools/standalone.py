"""The app as one HTML file, for testers in a browser: the release bundle with its fonts, images and icon embedded.
Recitations stream from hisnmuslim.com, everyayah.com and mp3quran.net (the app downloads them instead); phone-only features
(reminders, widgets, silencing, the floating dhikr) are simply absent in a browser.
Usage: python tools/standalone.py <bundle dir> <out.html>"""
import base64, hashlib, os, re, sys, json

SRC, OUT = sys.argv[1], sys.argv[2]
def read(p): return open(os.path.join(SRC, p), encoding='utf-8').read()
def b64(p): return base64.b64encode(open(os.path.join(SRC, p), 'rb').read()).decode('ascii')
def sha256_csp(text): return "'sha256-%s'" % base64.b64encode(hashlib.sha256(text.encode('utf-8')).digest()).decode('ascii')

html, js, css = read('index.html'), read('app.js'), read('app.css')
# inline any route-level lazy chunks so the standalone HTML stays 100% self-contained
chunk_css = [read(f) for f in sorted(os.listdir(SRC)) if f.startswith('chunk-') and f.endswith('.css')]
chunk_js = [read(f) for f in sorted(os.listdir(SRC)) if f.startswith('chunk-') and f.endswith('.js')]
if chunk_css:
    css = css + '\n' + '\n'.join(chunk_css)
if chunk_js:
    js = js + ';\n' + ';\n'.join(chunk_js)
# fonts inside the stylesheet
css = re.sub(r'url\((fonts/[^)]+\.woff2)\)', lambda m: 'url(data:font/woff2;base64,%s)' % b64(m.group(1)), css)
# every shipped image, by the path the app asks for (A.asset)
assets = {}
for root, _, files in os.walk(os.path.join(SRC, 'img')):
    for f in files:
        if f.endswith('-xl.webp'):  # only for a card saved at its full size, which does without it here
            continue
        full = os.path.join(root, f); rel = os.path.relpath(full, SRC).replace(os.sep, '/')
        kind = 'svg+xml' if f.endswith('.svg') else f.rsplit('.', 1)[1]
        assets[rel] = 'data:image/%s;base64,%s' % (kind, b64(rel))
for f in sorted(os.listdir(os.path.join(SRC, 'quran'))):
    if re.fullmatch(r'p[0-9]+[.]woff2', f):
        rel = 'quran/' + f
        assets[rel] = 'data:font/woff2;base64,' + b64(rel)
icon = 'data:image/svg+xml;base64,' + b64('icon.svg')
assets['icon.svg'] = icon

boot_code = 'window.ADHKAR_WEB_AUDIO=true;window.ADHKAR_CHUNKS=null;window.ASSETS=' + json.dumps(assets) + ';'
app_code = '\n' + js.replace('</script', '<\\/script') + '\n'
csp = ("default-src 'none'; script-src %s %s; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; "
       "media-src https://www.hisnmuslim.com https://everyayah.com https://cdn.mp3quran.net; connect-src data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'") % (sha256_csp(boot_code), sha256_csp(app_code))
html = re.sub(r'<meta http-equiv="Content-Security-Policy" content="[^"]*">', '<meta http-equiv="Content-Security-Policy" content="%s">' % csp, html)
html = re.sub(r'<link rel="preload"[^>]*>\n?', '', html)
html = html.replace('<link rel="icon" href="icon.svg" type="image/svg+xml">', '<link rel="icon" href="%s" type="image/svg+xml">' % icon)
html = html.replace('<link rel="stylesheet" href="app.css">', '<style>\n' + css + '\n</style>')
boot = '<script>' + boot_code + '</script>\n'
html = html.replace('<script src="app.js"></script>', boot + '<script>' + app_code + '</script>')
assert 'src="app.js"' not in html and 'href="app.css"' not in html
open(OUT, 'w', encoding='utf-8').write(html)
print('standalone: %s, %d KB' % (OUT, len(html.encode('utf-8')) // 1024))

# the same page as a hosted Artifact: the host supplies the document skeleton and its own security policy, and blocks
# media from other sites, so the recitation player stays out rather than failing
if len(sys.argv) > 3:
    art = html.replace('window.ADHKAR_WEB_AUDIO=true;', 'window.ADHKAR_WEB_AUDIO=false;')
    art = re.sub(r'<!doctype html>\s*', '', art, flags=re.I)
    art = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n?', '', art)
    art = re.sub(r'<meta charset="utf-8">\n?|<meta name="viewport"[^>]*>\n?', '', art)
    art = re.sub(r'</?html[^>]*>\n?|</?head>\n?|</?body[^>]*>\n?', '', art)
    m = re.search(r'<title>[^<]*</title>\n?', art); art = m.group(0) + art.replace(m.group(0), '', 1)
    open(sys.argv[3], 'w', encoding='utf-8').write(art)
    print('artifact page: %s, %d KB' % (sys.argv[3], len(art.encode('utf-8')) // 1024))
