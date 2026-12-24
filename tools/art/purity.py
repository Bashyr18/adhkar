"""Finishes the wuḍūʾ and ghusl drawings: the paper left showing through a gap is taken out, and a drawing that runs off
its sheet fades away there instead of ending in a straight cut.
   python tools/art/purity.py <folder of the original WebPs>   ->  web/img/purity/<step>.webp"""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web', 'img', 'purity')
# a point inside each gap; the sides that run off the sheet, with how far each fades
WORK = {
    'prepare': ([(490, 220)], {}),
    'wipe': ([(223, 235), (430, 246)], {'b': 70}),
    'feet': ([(370, 100)], {'l': 90, 't': 70, 'r': 70, 'b': 60}),
    'body': ([(320, 582)], {'b': 36}),
    'rinse': ([], {'b': 70}),
    'roots': ([(223, 300), (423, 300)], {'b': 70}),
}
for name, (gaps, sides) in WORK.items():
    im = Image.open(os.path.join(SRC, name + '.webp')).convert('RGBA')
    px = np.asarray(im).astype('float32').copy()
    alpha = px[..., 3]
    seen = np.where(alpha > 128)
    y0, y1, x0, x1 = seen[0].min(), seen[0].max(), seen[1].min(), seen[1].max()
    paper = (px[..., :3].min(-1) > 246) & (alpha > 128)
    lab, _ = nd.label(paper)
    for x, y in gaps:
        if not lab[y, x]:
            print(name, 'no paper at', x, y, px[y, x])
            continue
        hole = nd.binary_dilation(lab == lab[y, x], iterations=2)
        soft = nd.gaussian_filter(hole.astype('float32'), 0.9)
        alpha *= 1 - np.clip(soft, 0, 1)
        print(name, 'gap', int(hole.sum()))
    yy, xx = np.mgrid[0:im.height, 0:im.width].astype('float32')
    for side, far in sides.items():
        d = {'l': xx - x0, 'r': x1 - xx, 't': yy - y0, 'b': y1 - yy}[side] / far
        d = np.clip(d, 0, 1)
        alpha *= d * d * (3 - 2 * d)
    px[..., 3] = alpha
    Image.fromarray(px.clip(0, 255).astype('uint8'), 'RGBA').save(os.path.join(OUT, name + '.webp'), quality=88, alpha_quality=80, method=6)
