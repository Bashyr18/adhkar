"""The outlines of a land's trees as they stand, for the shadows they throw on its ground (tools/art/render.js lands).
   python tools/art/shape.py <folder of the groves' PNGs> <out folder>  ->  shape-<grove>.png"""
import sys
from PIL import Image, ImageChops, ImageOps

SRC, OUT = sys.argv[1:3]
P = 66.4 * 0.8
NEAR = {}
NEAR['south'] = [(-10.6, 1, 0, 1, 0), (-13.6, 2, 2, 0.92, 1), (12.9, 1, 1, 0.98, 1), (-8.3, 4.5, 2, 0.8, 0), (9.3, 4.5, 2, 0.78, 1)]
NEAR['cool'] = [(-10.6, 1, 0, 1, 0), (-13.6, 2, 1, 0.92, 1), (12.9, 1, 2, 0.98, 1), (-8.3, 4.5, 1, 0.8, 0), (9.3, 4.5, 1, 0.78, 1)]
NEAR['khorasan'] = [(-10.6, 1, 0, 0.86, 0), (-13.6, 2, 1, 0.92, 1), (12.9, 1, 2, 0.98, 1), (-8.3, 4.5, 1, 0.74, 0), (9.3, 4.5, 1, 0.78, 1)]
NEAR['sakura'] = [(-10.6, 1, 5, 1, 0), (-13.6, 2, 0, 0.92, 1), (12.9, 1, 2, 0.98, 1), (-8.3, 4.5, 0, 0.66, 0), (9.3, 4.5, 5, 0.7, 1)]
NEAR['maghreb'] = [(-9.2, 1, 2, 0.98, 0), (-12.6, 2, 1, 1, 1), (12.4, 1, 1, 1.05, 0), (10.4, 1, 2, 0.98, 1), (-7.6, 4.5, 0, 0.84, 0), (9, 4.5, 0, 0.9, 0)]
NEAR['ottoman'] = [(-9.2, 1, 0, 1, 0), (-12.6, 2, 1, 0.94, 1), (12.4, 1, 1, 0.86, 0), (10.4, 1, 0, 0.98, 1), (-7.6, 4.5, 2, 0.78, 0), (9, 4.5, 2, 0.8, 0)]
NEAR['coco'] = [(-9.1, 2, 2, 1, 0), (-11.6, 2, 1, 0.9, 1), (10.9, 2, 2, 1, 1), (-6.35, 4.5, 0, 0.97, 0), (-4.55, 4.5, 1, 0.98, 0), (8.9, 4.5, 1, 1.1, 1)]
for g, trees in NEAR.items():
    ch = [Image.new('L', (round(34 * P), round(10 * P))) for _ in 'ab']
    for x, z, k, size, turn in trees:
        a = Image.open(f'{SRC}/{g}{k}-back-noon.png').convert('RGBA')
        a.alpha_composite(Image.open(f'{SRC}/{g}{k}-front-noon.png').convert('RGBA'))
        a = a.getchannel('A')
        if turn:
            a = ImageOps.mirror(a)
        a = a.resize((round(a.width * P / 66.4 * size), round(a.height * P / 66.4 * size)), Image.LANCZOS)
        c = ch[0 if z == 4.5 else 1]
        one = Image.new('L', c.size)
        one.paste(a, (round((x + 17 - 3.3 * size) * P), round((9 - 7.4 * size) * P)))
        c.paste(ImageChops.lighter(c, one))
    Image.merge('RGB', (*ch, Image.new('L', ch[0].size))).save(f'{OUT}/shape-{g}.png', optimize=True)
