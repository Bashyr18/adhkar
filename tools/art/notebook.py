"""Packs the rendered journal (tools/art/notebook.js) for the app: web/img/desk/<light>-<leather>.webp
   python tools/art/notebook.py <folder of PNGs>"""
import glob
import os
import sys
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web', 'img', 'desk')
os.makedirs(OUT, exist_ok=True)
for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.png'))):
    to = os.path.join(OUT, os.path.basename(f)[:-4] + '.webp')
    Image.open(f).convert('RGB').resize((640, 533), Image.LANCZOS).save(to, quality=80, method=6)
    print(os.path.basename(to), os.path.getsize(to) // 1024, 'KB')
