"""The pages made for searching: what the app holds, in plain words that need no script to be read, in English (docs/about/)
and Arabic (docs/ar/), from store/listing.md, with the questions people ask; the facts a machine reads; the map of the
site; and llms.txt for assistants.   python -I tools/site.py      Run it after the listing or the version changes."""
import datetime, html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOCS, BASE = ROOT / 'docs', 'https://bashyr18.github.io/adhkar/'
PLAY = 'https://play.google.com/store/apps/details?id=com.b3labs.adhkar'
REPO = 'https://github.com/Bashyr18/adhkar'
GET = REPO + '/releases/latest/download/'
FILM = '9dSHZHIBaWA'
VERSION = (ROOT / 'VERSION').read_text().split()[0]
TODAY = datetime.date.today().isoformat()
listing = (ROOT / 'store/listing.md').read_text(encoding='utf-8')
full = [m.strip() for m in re.findall(r'^#+ Full description[^\n]*\n(.*?)\n(?=---|\n#)', listing, re.S | re.M)]
assert len(full) == 2, 'store/listing.md holds one description in each language'

L = {
    'en': dict(dir='ltr', path='about/', text=full[0], name='Adhkar', shots='light',
        title='Adhkar: Free Islamic App for Quran, Adhkar & Prayer Times',
        desc='The whole Quran, authentic morning and evening adhkar, offline prayer times, Qibla, fiqh answers and inheritance shares. No ads, no account. Android, Wear OS, Windows.',
        h1='Adhkar, a free Islamic app for the whole day', get='Get it on Google Play', win='Windows', apk='Android file', guide='See it in pictures',
        other='العربية', ask='Questions', alt=['Today: the next prayer over a living sky', 'The Quran: where you stopped and today’s pages', 'A dhikr with its source', 'Each heir’s share, worked out'],
        qa=[('Is Adhkar free?', 'Yes. There are no ads, no subscription and no account, and the code is open source (GPL-3.0).'),
            ('Does it work without the internet?', 'Yes. Prayer times, Qibla, the adhkar and the fiqh answers work offline. The internet is used for what you ask for, such as downloading recitations or showing live weather.'),
            ('Which devices does it run on?', 'Android phones, tablets and foldables, Wear OS watches, and Windows computers. An iPhone edition is planned.'),
            ('Where do the adhkar come from?', 'From the Quran and the Sunnah. Each one shows its source and the grade of its hadith.'),
            ('Can it work out Islamic inheritance?', 'Yes. Tap the family on a tree and see each heir’s share with its verse or hadith, in the four madhhabs. Take a real estate to a scholar.'),
            ('Is there an Arabic edition?', 'Yes. The whole app is in English and Arabic.')]),
    'ar': dict(dir='rtl', path='ar/', text=full[1], name='أذكار: الصلاة والذكر', shots='ar-light',
        title='أذكار: تطبيق إسلامي مجاني للقرآن والأذكار ومواقيت الصلاة',
        desc='القرآن الكريم كاملًا، وأذكار الصباح والمساء بمصادرها، ومواقيت الصلاة والقبلة دون إنترنت، وأجوبة فقهية، وقسمة المواريث. بلا إعلانات ولا حساب.',
        h1='أذكار، تطبيق إسلامي مجاني ليومك كله', get='من Google Play', win='ويندوز', apk='ملف أندرويد', guide='شاهده بالصور',
        other='English', ask='أسئلة', alt=['اليوم: الصلاة القادمة تحت سماء حية', 'القرآن: حيث توقفت وصفحات اليوم', 'ذكر بمصدره', 'نصيب كل وارث'],
        qa=[('هل تطبيق أذكار مجاني؟', 'نعم، بلا إعلانات ولا اشتراك ولا حساب، وهو مفتوح المصدر (GPL-3.0).'),
            ('هل يعمل دون إنترنت؟', 'نعم. مواقيت الصلاة والقبلة والأذكار والأجوبة الفقهية تعمل دون إنترنت، ولا يُستخدم الإنترنت إلا لما تطلبه، كتنزيل التلاوات أو عرض الطقس.'),
            ('على أي الأجهزة يعمل؟', 'هواتف أندرويد والأجهزة اللوحية والقابلة للطي، وساعات Wear OS، وحواسيب ويندوز. ونسخة آيفون قادمة إن شاء الله.'),
            ('ما مصدر الأذكار؟', 'القرآن والسنة، ومع كل ذكر مصدره ودرجة حديثه.'),
            ('هل يقسم المواريث؟', 'نعم. اضغط أفراد الأسرة على الشجرة، وانظر نصيب كل وارث بآيته أو حديثه، على المذاهب الأربعة. واعرض التركة الحقيقية على عالم.'),
            ('هل هو متاح بالعربية والإنجليزية؟', 'نعم، التطبيق كله باللغتين.')]),
}
CSS = """:root{color-scheme:light dark;--bg:#f6f1e6;--ink:#1d1a16;--dim:#5f584c;--gold:#8a6320;--card:#fffdf8;--line:#e3d9c4}
@media(prefers-color-scheme:dark){:root{--bg:#07080d;--ink:#f5f0e7;--dim:#b5ad9f;--gold:#e3bd7c;--card:#12141c;--line:#292c38}}
@font-face{font-family:Quicksand;src:url(../guide/fonts/Quicksand-400-700-latin.woff2) format('woff2');font-weight:400 700;font-display:swap}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:500 17px/1.65 Quicksand,system-ui,sans-serif}
main,header,footer{max-width:1060px;margin:auto;padding:0 20px}header{display:flex;align-items:center;gap:12px;padding-block:20px}
header img{width:36px;height:36px}header b{flex:1;font-size:19px}a{color:var(--gold)}header a,footer a{display:inline-block;padding:12px 4px}
h1{font-size:clamp(32px,6vw,54px);line-height:1.14;margin:28px 0 16px;max-width:17ch;text-wrap:balance}h2{font-size:21px;margin:0 0 10px}
.lead{max-width:62ch;color:var(--dim)}.get{display:flex;flex-wrap:wrap;gap:12px;margin:26px 0 36px}
.get a{padding:13px 22px;border-radius:99px;border:1px solid var(--line);background:var(--card);text-decoration:none;font-weight:700}
.get a:first-child{background:#d9b26f;color:#1d1408;border-color:#d9b26f}
.shots{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:40px}.shots img{width:100%;height:auto;border-radius:22px;border:1px solid var(--line)}
.parts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px}section{background:var(--card);border:1px solid var(--line);border-radius:22px;padding:24px}
ul{margin:0;padding-inline-start:20px}li{margin-block:6px}.ask{margin-top:16px}.ask h3{font-size:18px;margin:20px 0 4px}.ask p{margin:0;color:var(--dim);max-width:68ch}
footer{padding-block:28px 48px;color:var(--dim);display:flex;flex-wrap:wrap;gap:4px 20px}footer p{flex-basis:100%;margin:0}
@media(max-width:640px){.shots{grid-template-columns:1fr 1fr}}"""


def app(k):
    d = L[k]
    return {'@type': 'MobileApplication', '@id': BASE + '#app', 'name': 'Adhkar', 'alternateName': ['Adhkār', 'أذكار', 'Azkar', 'Athkar'],
            'url': BASE + d['path'], 'description': d['desc'], 'applicationCategory': 'LifestyleApplication', 'operatingSystem': 'Android, Wear OS, Windows',
            'softwareVersion': VERSION, 'inLanguage': ['en', 'ar'], 'isAccessibleForFree': True, 'license': 'https://www.gnu.org/licenses/gpl-3.0.html',
            'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'}, 'installUrl': PLAY, 'downloadUrl': GET + 'Adhkar.apk',
            'image': BASE + 'guide/shots/share.jpg', 'screenshot': [f'{BASE}guide/shots/{d["shots"]}/{s}.webp' for s in SHOTS],
            'sameAs': [PLAY, REPO], 'author': {'@type': 'Person', 'name': 'Bashir Badmus', 'url': 'https://www.linkedin.com/in/bashirbadmus/'}}


SHOTS = ['today', 'quran', 'reader', 'shares']
ld = lambda *g: '<script type="application/ld+json">' + json.dumps({'@context': 'https://schema.org', '@graph': list(g)}, ensure_ascii=False).replace('</', '<\\/') + '</script>'
film = {'@type': 'VideoObject', 'name': 'Adhkar, the launch film', 'description': L['en']['desc'], 'thumbnailUrl': BASE + 'guide/shots/film.webp', 'uploadDate': '2026-12-31',
        'embedUrl': 'https://www.youtube.com/embed/' + FILM, 'url': 'https://youtu.be/' + FILM}
e = html.escape


def page(k):
    d, o = L[k], L['ar' if k == 'en' else 'en']
    parts = re.split(r'\n\s*\n', d['text'])
    blocks = ''
    for p in parts[1:]:
        lines = p.split('\n')
        if len(lines) > 1:
            head = lines[0].capitalize() if k == 'en' else lines[0]
            for w in ('Quran', 'Qibla', 'Ramadan', 'Holy'):
                head = re.sub(rf'\b{w.lower()}\b', w, head)
            blocks += f'<section><h2>{e(head)}</h2><ul>' + ''.join(f'<li>{e(x.lstrip("• "))}</li>' for x in lines[1:]) + '</ul></section>\n'
    faq = {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in d['qa']]}
    g = '../guide/' + ('?lang=ar' if k == 'ar' else '')
    return f'''<!doctype html>
<html lang="{k}" dir="{d['dir']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(d['title'])}</title>
<meta name="description" content="{e(d['desc'])}">
<link rel="canonical" href="{BASE}{d['path']}">
<link rel="alternate" hreflang="en" href="{BASE}about/">
<link rel="alternate" hreflang="ar" href="{BASE}ar/">
<link rel="alternate" hreflang="x-default" href="{BASE}about/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Adhkar">
<meta property="og:title" content="{e(d['title'])}">
<meta property="og:description" content="{e(d['desc'])}">
<meta property="og:url" content="{BASE}{d['path']}">
<meta property="og:image" content="{BASE}guide/shots/share.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../guide/logo.webp" type="image/webp">
<style>{CSS}</style>
{ld(app(k), film, faq)}
</head>
<body>
<header><img src="../guide/logo.webp" alt="" width="36" height="36"><b>{e(d['name'])}</b><a href="../{o['path']}" lang="{'ar' if k == 'en' else 'en'}">{d['other']}</a></header>
<main>
<h1>{e(d['h1'])}</h1>
<p class="lead">{e(parts[0])}</p>
<p class="get"><a href="{PLAY}">{d['get']}</a><a href="{GET}Adhkar-Setup.exe">{d['win']}</a><a href="{GET}Adhkar.apk">{d['apk']}</a><a href="{g}">{d['guide']}</a></p>
<div class="shots">{''.join(f'<img src="../guide/shots/{d["shots"]}/{s}.webp" alt="{e(a)}" width="720" height="1491" loading="lazy">' for s, a in zip(SHOTS, d['alt']))}</div>
<div class="parts">
{blocks}</div>
<section class="ask"><h2>{d['ask']}</h2>{''.join(f'<h3>{e(q)}</h3><p>{e(a)}</p>' for q, a in d['qa'])}</section>
</main>
<footer><a href="{g}">{d['guide']}</a><a href="../privacy.html">{'Privacy' if k == 'en' else 'الخصوصية'}</a><a href="{REPO}">GitHub</a><a href="https://youtu.be/{FILM}">{'The film' if k == 'en' else 'الفيلم'}</a><p>{e(parts[-1])}</p></footer>
</body>
</html>
'''


for k, d in L.items():
    (DOCS / d['path']).mkdir(exist_ok=True)
    (DOCS / d['path'] / 'index.html').write_text(page(k), encoding='utf-8', newline='\n')
urls = ['guide/', 'about/', 'ar/', 'privacy.html']
(DOCS / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + ''.join(f'<url><loc>{BASE}{u}</loc><lastmod>{TODAY}</lastmod></url>\n' for u in urls) + '</urlset>\n', encoding='utf-8', newline='\n')
(DOCS / 'llms.txt').write_text(f'# Adhkar (Adhkār, أذكار)\n\n> {L["en"]["desc"]}\n\n- Google Play: {PLAY}\n- Windows and Android files: {REPO}/releases/latest\n- Guide with pictures: {BASE}guide/\n- Arabic: {BASE}ar/\n- Source (GPL-3.0): {REPO}\n- Made by Bashir Badmus\n- Version {VERSION}\n\n{full[0]}\n\n## Questions\n\n'
    + '\n\n'.join(f'**{q}** {a}' for q, a in L['en']['qa']) + '\n', encoding='utf-8', newline='\n')
# the guide: the same facts in its head
g = DOCS / 'guide' / 'index.html'
s = g.read_text(encoding='utf-8')
mark = '<!-- facts: tools/site.py -->'
block = f'{mark}\n    <!-- prettier-ignore -->\n    {ld(app("en"), film)}\n    <!-- /facts -->'
s = re.sub(re.escape(mark) + r'.*?<!-- /facts -->', lambda m: block, s, flags=re.S) if mark in s else s.replace('    <link rel="icon" href="logo.webp"', f'    {block}\n    <link rel="icon" href="logo.webp"', 1)
g.write_text(s, encoding='utf-8', newline='\n')
print('docs/about, docs/ar, sitemap.xml, llms.txt and the guide\u2019s facts, for', VERSION)
