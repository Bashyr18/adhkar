"""Build the optional offline index from an unmodified GeoNames dump.
python tools/build_cities.py cities15000.zip countryInfo.txt
The dump does not say which language an alternate name is in, so the app's own list takes its Arabic from
tools/city_names_ar.txt, and the rest keep one only when every letter in it is Arabic's own.
Source https://download.geonames.org/export/dump/ (CC BY 4.0).
"""
import json
import re
import sys
import unicodedata
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1] / 'web'
countries = {}
for line in Path(sys.argv[2]).read_text(encoding='utf-8').splitlines():
    if line and not line.startswith('#'):
        fields = line.split('\t')
        countries[fields[0]] = fields[4]


def fold(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s.lower())
                   if not unicodedata.combining(c) and c not in "ʿʾ'’‘-`")


starter = {}
for line in (root / 'js/cities.js').read_text(encoding='utf8').split('`')[1].splitlines():
    name, country, cc, lat, lng, zone = line.split('|')[:6]
    starter.setdefault(cc, []).append((name, float(lat), float(lng)))
    countries[cc] = country

own = {}
for entry in re.split(r'[;\n]', (Path(__file__).parent / 'city_names_ar.txt').read_text(encoding='utf-8')):
    if entry.strip():
        name, cc, arabic = entry.split('|')
        own[name + '|' + cc] = arabic
ARABIC = re.compile(r'(?!.*\u0649[\u0621-\u064a])[\u0621-\u063a\u0641-\u064a][\u0621-\u063a\u0641-\u064a -]{1,44}')

starter_aliases = {}
rows = []
with zipfile.ZipFile(sys.argv[1]) as archive:
    for line in archive.read('cities15000.txt').decode().splitlines():
        f = line.split('\t')
        name, ascii_name, aliases, lat, lng = f[1:6]
        cc, zone = f[8], f[17]
        if not zone or cc not in countries or f[7] in ('PPLH', 'PPLQ'):
            continue
        names = aliases.split(',')
        # a final ه or ى is usually a hurried ة or ي: another spelling is better
        arabic = min((n for n in names if ARABIC.fullmatch(n)), key=lambda n: n[-1] in 'هى', default='')
        near = [n for n, x, y in starter.get(cc, []) if abs(x-float(lat)) < .1 and abs(y-float(lng)) < .1]
        match = next((n for n in near if fold(n) == fold(name)), None)
        if not match and any(fold(n) == fold(name) and abs(x-float(lat)) < .5 and abs(y-float(lng)) < .5
                             for n, x, y in starter.get(cc, [])):
            continue
        if match:
            if arabic:
                starter_aliases[match + '|' + cc] = arabic
            continue
        alias = ascii_name if fold(name) != fold(ascii_name) else ''
        rows.append((int(f[14]), [name, cc, float(lat), float(lng), zone, arabic, alias]))
starter_aliases.update(own)
rows.sort(key=lambda r: -r[0])
data = dict(countries=countries, rows=[row for _, row in rows])
(root / 'cities-extra.js').write_text('/* GeoNames, CC BY 4.0. See NOTICE.md. */\nwindow.CityIndex=' +
    json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf8')
print(len(rows), 'additional cities')

# the app's own list carries its Arabic names itself, so they are there before the larger list is opened
listed = root / 'js/cities.js'
head, body, tail = listed.read_text(encoding='utf8').split('`', 2)
out = []
for line in body.split('\n'):
    if '|' in line:
        f = line.split('|')[:6]
        line = '|'.join(f + [starter_aliases[f[0] + '|' + f[2]]])
    out.append(line)
with open(listed, 'w', encoding='utf8', newline='\n') as f:
    f.write(head + '`' + '\n'.join(out) + '`' + tail)
