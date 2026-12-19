"""Packs the rendered pictures (tools/art/render.js) for the app as WebP.
   python tools/art/pack.py notebook <folder of PNGs>   ->  web/img/desk/<light>-<leather>.webp
   python tools/art/pack.py sections <folder of PNGs>   ->  web/img/desk/<section>-<theme>.webp
   python tools/art/pack.py today <folder of PNGs>      ->  web/img/today/<place>-<light>.webp
   python tools/art/pack.py friday <folder of PNGs>     ->  web/img/today/friday-<theme>.webp"""
import glob
import os
import sys
from PIL import Image

KIND, SRC = sys.argv[1:3]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web', 'img', {'notebook': 'desk', 'sections': 'desk', 'today': 'today', 'friday': 'today'}[KIND])
# the size each layer is kept at, and how hard it is pressed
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
        im = im.convert('RGBA')
        # the chart the puddles and the snow grow by is data, not a picture: kept exactly
        if name == 'sand-chart':
            to = os.path.join(OUT, name + '.webp')
            # one grey picture: how low each place lies above, how soon snow lies there below (colour is stored at half size)
            low, lies, _ = im.convert('RGB').resize((1600, 390), Image.LANCZOS).split()
            both = Image.new('L', (1600, 780))
            both.paste(low, (0, 0))
            both.paste(lies, (0, 390))
            both.save(to, quality=82, method=6)
            print(os.path.basename(to), os.path.getsize(to) // 1024, 'KB')
            continue
        # the land in the rain and under snow is laid over the land of the hour, a little smaller
        land = name.startswith('sand') and name.split('-')[1][:3] in ('wet', 'mir', 'sno')
        w, h, q = (2000, 488, 70) if land else (2400, 585, 72) if name[:4] in ('sand', 'cour') else (2000, 800, 64) if name.endswith('near') else (1700, 680, 50) if name.endswith('far') else (960, 996, 82)
    elif KIND == 'friday':
        im, w, h, q, name = im.convert('RGB'), 900, 600, 78, 'friday-' + name
    to = os.path.join(OUT, name + '.webp')
    im.resize((w, h), Image.LANCZOS).save(to, quality=q, method=6, alpha_quality=80)
    print(os.path.basename(to), os.path.getsize(to) // 1024, 'KB')
