"""Packs the rendered pictures (tools/art/render.js) for the app as WebP.
   python tools/art/pack.py notebook <folder of PNGs>   ->  web/img/desk/<light>-<leather>.webp
   python tools/art/pack.py sections <folder of PNGs>   ->  web/img/desk/<section>-<theme>.webp
   python tools/art/pack.py sky <folder of PNGs>        ->  web/img/sky/<light>-<layer>.webp
   python tools/art/pack.py today <folder of PNGs>      ->  web/img/today/<place>-<light>.webp
   python tools/art/pack.py friday <folder of PNGs>     ->  web/img/today/friday-<theme>.webp"""
import glob
import os
import sys
from PIL import Image

KIND, SRC = sys.argv[1:3]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web', 'img', {'notebook': 'desk', 'sections': 'desk', 'sky': 'sky', 'today': 'today', 'friday': 'today'}[KIND])
# the size each layer is kept at, and how hard it is pressed
SIZE = {'sky': (480, 320, 95), 'land': (900, 600, 80), 'clouds': (1200, 300, 72), 'mist': (800, 133, 60)}
os.makedirs(OUT, exist_ok=True)
for f in sorted(glob.glob(os.path.join(SRC, '*.png'))):
    name = os.path.basename(f)[:-4]
    im = Image.open(f)
    if KIND == 'notebook':
        im, w, h, q = im.convert('RGB'), 640, 533, 80
    elif KIND == 'sections':
        im, h, q = im.convert('RGB'), 440 if name.startswith('will') else 520, 90
        w = round(im.width * h / im.height)
    elif KIND == 'today':
        im, w, h, q = im.convert('RGBA'), 560, 581, 80
    elif KIND == 'friday':
        im, w, h, q, name = im.convert('RGB'), 900, 600, 78, 'friday-' + name
    else:
        layer = name.split('-')[1]
        w, h, q = SIZE[layer]
        im = im.convert('RGB' if layer == 'sky' else 'RGBA')
    to = os.path.join(OUT, name + '.webp')
    im.resize((w, h), Image.LANCZOS).save(to, quality=q, method=6, alpha_quality=80)
    print(os.path.basename(to), os.path.getsize(to) // 1024, 'KB')
