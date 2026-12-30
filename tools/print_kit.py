"""The sheets to print for a masjid, and the QR codes of the guide and of the app's own printouts.

    python tools/print_kit.py

Writes docs/guide/qr-{get,donate}[-ar].svg and, through Edge or Chrome, the A4 files in docs/guide/print/:
  Adhkar-masjid[-ar].pdf    page 1 a poster, page 2 four hand-outs to cut
  Adhkar-support[-ar].pdf   the iOS fund, for someone who asks how to help

Everything on them but the screens is vector, so they are sharp at any size. Two rules:
- no āyah, hadith or duʿāʾ on them, because hand-outs end on the ground;
- no bank account on paper: it cannot be corrected once it is printed. The code opens the page, which can be.
"""
import base64, os, pathlib, re, shutil, subprocess, sys, tempfile

import qrcode

ROOT = pathlib.Path(__file__).resolve().parent.parent
GUIDE = ROOT / 'docs' / 'guide'
OUT = GUIDE / 'print'
SITE = 'https://bashyr18.github.io/adhkar/guide/'
LINK = {
    ('get', 'en'): SITE + '#get',
    ('get', 'ar'): SITE + '?lang=ar#get',
    ('donate', 'en'): SITE + '#donate',
    ('donate', 'ar'): SITE + '?lang=ar#donate',
}
QUIET = 4


def matrix(text):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=0)
    q.add_data(text)
    q.make(fit=True)
    return q.get_matrix()


def into_app():
    """The two codes web/js/print.js draws on paper, as rows of bits in base 64."""
    f = ROOT / 'web' / 'js' / 'print.js'
    s = f.read_text(encoding='utf-8')
    for lang in ('en', 'ar'):
        rows = matrix(LINK['get', lang])
        bits = ''.join('1' if m else '0' for r in rows for m in r)
        bits += '0' * (-len(bits) % 8)
        code = base64.b64encode(bytes(int(bits[i:i + 8], 2) for i in range(0, len(bits), 8))).decode()
        s, n = re.subn(rf"(\n    {lang}: \[)[^\]]*\]", lambda m: f"{m[1]}\n      '{LINK['get', lang]}',\n      {len(rows)},\n      '{code}'\n    ]", s, count=1)
        assert n, 'web/js/print.js: no QR.' + lang
    f.write_text(s, encoding='utf-8', newline='\n')


def qr_svg(text):
    """One path, a run of dark modules at a time, on white with its quiet zone."""
    rows, d = matrix(text), []
    for y, row in enumerate(rows):
        x = 0
        while x < len(row):
            n = x
            while n < len(row) and row[n]:
                n += 1
            if n > x:
                d.append(f'M{x + QUIET} {y + QUIET}h{n - x}v1h-{n - x}z')
            x = n + 1
    size = len(rows) + 2 * QUIET
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size * 12}" height="{size * 12}" viewBox="0 0 {size} {size}" '
            f'shape-rendering="crispEdges"><path fill="#fff" d="M0 0h{size}v{size}H0z"/><path fill="#14110b" d="{"".join(d)}"/></svg>\n')


WORDS = {
    'en': {
        'name': 'Adhkār',
        'line': 'Adhkār, Qurʾān and Islamic knowledge',
        'free': 'Free. No ads. No account.',
        'scan': 'Scan to get the app',
        'on': 'Android · Windows · Wear OS',
        'has': ['Morning, evening and after ṣalāh', 'The whole Qurʾān, by page', 'Prayer times and qibla, offline'],
        'help': 'Help bring Adhkār to iPhone',
        'why': 'iOS apps are built and published from a Mac. This fund buys one.',
        'give': 'Scan to contribute',
        'how': 'Bank transfer or card',
    },
    'ar': {
        'name': 'أذكار',
        'line': 'الأذكار والقرآن والعلم الشرعي',
        'free': 'مجاني، بلا إعلانات ولا حساب.',
        'scan': 'امسح الرمز لتحميل التطبيق',
        'on': 'Android · Windows · Wear OS',
        'has': ['أذكار الصباح والمساء وبعد الصلاة', 'القرآن كاملًا بصفحاته', 'المواقيت والقبلة بلا إنترنت'],
        'help': 'ساهم في وصول أذكار إلى iPhone',
        'why': 'تطبيقات iOS تُبنى وتُنشر من جهاز ماك، وهذه المساهمات لشرائه.',
        'give': 'امسح الرمز للمساهمة',
        'how': 'تحويل بنكي أو بطاقة',
    },
}

CSS = """
@font-face{font-family:Quicksand;src:url(GUIDE/fonts/Quicksand-400-700-latin.woff2);font-weight:400 700;unicode-range:U+0-FF,U+131,U+152-153,U+2000-206F,U+2122}
@font-face{font-family:Quicksand;src:url(GUIDE/fonts/Quicksand-400-700-names.woff2);font-weight:400 700;unicode-range:U+2BB-2BF,U+1E00-1EFF}
@font-face{font-family:Quicksand;src:url(GUIDE/fonts/Quicksand-400-700-latin-ext.woff2);font-weight:400 700;unicode-range:U+100-2BA}
@font-face{font-family:Alyamama;src:url(GUIDE/fonts/Alyamama-arabic.woff2);font-weight:300 600;unicode-range:U+600-6FF,U+200C-200F}
@page{size:210mm 297mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:500 12pt/1.4 Quicksand,Alyamama,sans-serif;color:#1c1914;background:#fff}
a{color:inherit;text-decoration:none}
.p{width:210mm;height:297mm;overflow:hidden;position:relative;break-after:page;text-align:center}
.p:last-child{break-after:auto}
h1{font-weight:700;letter-spacing:-.01em;line-height:1.1}
[dir=rtl] *{letter-spacing:0!important}
.gold{color:#8c6420}
.soft{color:#574f43}
.ph{border-radius:5.4mm;border:.5mm solid #d9cfba;overflow:hidden;background:#f4efe4}
.ph img{display:block;width:100%}
.qr{display:block;border:.5mm solid #c39448;border-radius:5mm;overflow:hidden;background:#fff;flex:none}
.qr img{display:block;width:100%}
/* the poster */
.poster{padding:17mm 17mm 14mm;display:flex;flex-direction:column;align-items:center}
.poster .logo{width:21mm;height:21mm}
.poster h1{font-size:47pt;margin-top:2mm}
.poster .line{font-size:20pt;font-weight:600;margin-top:2.5mm}
.poster .free{font-size:14.5pt;margin-top:1.5mm}
.trio{display:flex;justify-content:center;align-items:flex-end;margin-top:8mm;height:120mm}
.trio .ph{width:50mm}
.trio .ph.mid{width:58mm;margin:0 -2.5mm;position:relative;z-index:1;border-radius:6mm;box-shadow:0 0 0 1.6mm #fff}
.scan{display:flex;align-items:center;gap:9mm;margin-top:auto;text-align:start}
.scan .qr{width:66mm;flex:none}
.scan b{display:block;font-size:24pt;line-height:1.2;font-weight:700}
.scan p{font-size:14pt;margin-top:3mm}
.url{font-size:11pt;margin-top:3mm;direction:ltr;unicode-bidi:isolate}
[dir=rtl] .url{text-align:right}
/* four hand-outs, cut on the two lines */
.four{display:grid;grid-template:1fr 1fr/1fr 1fr}
.card{padding:9mm 9mm 8mm;display:flex;flex-direction:column;align-items:center}
.card .top{display:flex;align-items:center;gap:3mm}
.card .logo{width:12mm;height:12mm}
.card h1{font-size:25pt}
.card .line{font-size:11.5pt;font-weight:600;margin-top:2mm}
.card ul{list-style:none;margin-top:5mm;font-size:11pt;line-height:1.75}
.card .qr{width:54mm;margin-top:auto;border-radius:4mm}
.card b{font-size:13.5pt;margin-top:3mm;font-weight:700}
.card p{font-size:9.5pt}
.card .url{font-size:8.5pt;margin-top:1mm}
.cut{position:absolute;background:repeating-linear-gradient(var(--a),#b9ad96 0 1.6mm,transparent 1.6mm 3.6mm)}
.cut.v{--a:180deg;left:50%;top:0;width:.25mm;height:100%}
.cut.h{--a:90deg;top:50%;left:0;height:.25mm;width:100%}
/* the fund */
.fund{padding:20mm 24mm 18mm;display:flex;flex-direction:column;align-items:center}
.fund .logo{width:20mm;height:20mm}
.fund h1{font-size:33pt;margin-top:7mm}
.fund .why{font-size:15pt;margin-top:4mm;max-width:155mm;text-wrap:balance}
.fund .mac{width:116mm;margin-top:10mm;border-radius:3mm;border:.5mm solid #d9cfba}
.fund .qr{width:74mm;margin-top:auto}
.fund b{font-size:22pt;margin-top:5mm;font-weight:700}
.fund p{font-size:14pt}
"""


def page(lang, body):
    d = 'rtl' if lang == 'ar' else 'ltr'
    css = CSS.replace('GUIDE', GUIDE.as_uri())
    return f'<!doctype html><html lang="{lang}" dir="{d}"><meta charset="utf-8"><title>{WORDS[lang]["name"]}</title><style>{css}</style><body>{body}'


def parts(lang):
    w, g = WORDS[lang], GUIDE.as_uri()
    sfx = '-ar' if lang == 'ar' else ''
    shot = lambda n: f'<div class="ph"><img src="{g}/shots/{n}.webp"></div>'
    logo = f'<img class="logo" src="{g}/logo.webp">'
    qr = lambda k: f'<a class="qr" href="{LINK[k, lang]}"><img src="{g}/qr-{k}{sfx}.svg"></a>'
    url = '<p class="url soft"><a href="%s">bashyr18.github.io/adhkar</a></p>'
    sides = ('ar-light/salah', 'ar-light/today', 'ar-light/qibla') if lang == 'ar' else ('light/salah', 'light/today', 'light/collection')
    mid = shot(sides[1]).replace('"ph"', '"ph mid"')
    poster = f"""<section class="p poster">{logo}<h1>{w['name']}</h1><p class="line">{w['line']}</p><p class="free soft">{w['free']}</p>
<div class="trio">{shot(sides[0])}{mid}{shot(sides[2])}</div>
<div class="scan">{qr('get')}<div><b>{w['scan']}</b><p class="soft">{w['on']}</p>{url % LINK['get', lang]}</div></div></section>"""
    card = f"""<div class="card"><div class="top">{logo}<h1>{w['name']}</h1></div><p class="line">{w['line']}</p>
<ul class="soft">{''.join(f'<li>{x}</li>' for x in w['has'])}<li>{w['free']}</li></ul>
{qr('get')}<b>{w['scan']}</b><p class="soft">{w['on']}</p>{url % LINK['get', lang]}</div>"""
    four = f'<section class="p four">{card * 4}<i class="cut v"></i><i class="cut h"></i></section>'
    fund = f"""<section class="p fund">{logo}<h1>{w['help']}</h1><p class="why soft">{w['why']}</p>
<img class="mac" src="{g}/shots/mac/app{sfx}-light.webp">
{qr('donate')}<b>{w['give']}</b><p class="soft">{w['how']}</p>{url % LINK['donate', lang]}</section>"""
    return {'masjid' + sfx: poster + four, 'support' + sfx: fund}


def browser():
    for p in (os.environ.get('CDP_BIN'), 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
              'C:/Program Files/Google/Chrome/Application/chrome.exe', shutil.which('google-chrome'), shutil.which('chromium')):
        if p and os.path.exists(p):
            return p
    sys.exit('print_kit: Edge or Chrome is needed')


def main():
    into_app()
    for (kind, lang), link in LINK.items():
        name = f'qr-{kind}{"-ar" if lang == "ar" else ""}.svg'
        (GUIDE / name).write_text(qr_svg(link), encoding='utf-8', newline='\n')
    OUT.mkdir(exist_ok=True)
    exe = browser()
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        for lang in WORDS:
            for name, body in parts(lang).items():
                src = pathlib.Path(tmp) / (name + '.html')
                src.write_text(page(lang, body), encoding='utf-8')
                pdf = OUT / f'Adhkar-{name}.pdf'
                pdf.unlink(missing_ok=True)
                subprocess.run([exe, '--headless=new', '--disable-gpu', '--no-first-run', f'--user-data-dir={tmp}/profile',
                                '--allow-file-access-from-files', '--no-pdf-header-footer', '--virtual-time-budget=4000',
                                f'--print-to-pdf={pdf}', src.as_uri()], check=True, capture_output=True, timeout=90)
                print(pdf.name, pdf.stat().st_size)


if __name__ == '__main__':
    main()
