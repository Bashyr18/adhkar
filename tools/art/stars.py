"""The bright stars of Today's night, from the Yale Bright Star Catalogue, 5th edition (public domain):
   python tools/art/stars.py bsc5.dat.gz  ->  web/js/stars.js
Each star is eight characters in base 36: right ascension and declination to a hundredth of a degree, how bright, and
its colour."""
import gzip
import os
import sys

D = '0123456789abcdefghijklmnopqrstuvwxyz'


def b36(n, w):
    s = ''
    for _ in range(w):
        s = D[n % 36] + s
        n //= 36
    return s


out = []
for l in gzip.open(sys.argv[1], 'rt', encoding='latin-1'):
    try:
        ra = (int(l[75:77]) + int(l[77:79]) / 60 + float(l[79:83]) / 3600) * 15
        dec = (int(l[84:86]) + int(l[86:88]) / 60 + int(l[88:90]) / 3600) * (-1 if l[83] == '-' else 1)
        mag = float(l[102:107])
    except ValueError:
        continue
    if mag > 4.1:
        continue
    try:
        bv = float(l[109:114])
    except ValueError:
        bv = 0.4
    out.append((mag, b36(round(ra * 100) % 36000, 3) + b36(round((dec + 90) * 100), 3) + D[min(35, round((mag + 1.6) * 6))] + D[min(35, max(0, round((bv + 0.4) * 14)))]))
out.sort()
to = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web', 'js', 'stars.js')
with open(to, 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* The %d brightest stars, made by tools/art/stars.py from the Yale Bright Star Catalogue (public domain) */\n' % len(out))
    f.write("window.STARS =\n  '" + ''.join(x[1] for x in out) + "';\n")
print(len(out), os.path.getsize(to))
