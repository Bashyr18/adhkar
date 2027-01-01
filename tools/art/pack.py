"""Packs the rendered pictures (tools/art/render.js) for the app as WebP.
   python tools/art/pack.py notebook <folder of PNGs>   ->  web/img/desk/<light>-<leather>.webp
   python tools/art/pack.py sections <folder of PNGs>   ->  web/img/desk/<section>-<theme>.webp
   python tools/art/pack.py today <folder of PNGs>      ->  web/img/today/<place>-<light>.webp
   python tools/art/pack.py lands <folder of PNGs>      ->  web/img/today/<land>/<masjid or sand>-<light>.webp and
                                                             web/img/today/lands/<land>.webp for choosing one
   python tools/art/pack.py friday <folder of PNGs>     ->  web/img/today/friday-<theme>.webp
   python tools/art/pack.py lantern <folder of PNGs>    ->  web/img/ramadan/<lantern, tassel or chain>-<light>.webp
   python tools/art/pack.py greet <folder of PNGs>      ->  web/img/greet/<day>.webp"""
import glob
import os
import sys
from PIL import Image

KIND, SRC = sys.argv[1:3]
if KIND == 'lands':
    from concurrent.futures import ThreadPoolExecutor
    base = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web', 'img', 'today')
    os.makedirs(os.path.join(base, 'lands'), exist_ok=True)

    def one(f):
        land, name = os.path.basename(f)[:-4].split('_')
        if os.environ.get('XL'):
            # drawn 2160 wide (render.js cards), for the masjid of a card that is saved at its full size
            to = os.path.join(base, '' if land == 'classic' else land, name + '-xl.webp')
            Image.open(f).convert('RGBA').resize((1800, 1869), Image.LANCZOS).save(to, quality=80, method=6, alpha_quality=70)
            return os.path.getsize(to)
        to = os.path.join(base, '' if land == 'classic' else land, name + '.webp')
        os.makedirs(os.path.dirname(to), exist_ok=True)
        im = Image.open(f).convert('RGBA')
        over = name.split('-')[1][:3] in ('wet', 'mir', 'sno')
        # on the sharpest phone the masjid is some 530 pixels wide and the land shown is some 1,250 of these
        size, q = ((720, 748), 82) if name[:4] == 'masj' else ((1760, 429), 72) if over else ((2100, 512), 76)
        (im if im.size == size else im.resize(size, Image.LANCZOS)).save(to, quality=q, method=6, alpha_quality=60)
        if name == 'masjid-noon':
            # the card to choose it by: the masjid on its own ground, under a plain sky
            w, h = 480, 400
            card = Image.new('RGBA', (1, h))
            for y in range(h):
                k = min(1, y / h * 1.15)
                card.putpixel((0, y), tuple(round(a + (b - a) * k) for a, b in zip((86, 140, 190), (214, 224, 226))) + (255,))
            card = card.resize((w, h))
            m, x, foot = 356, 62, 362
            ground = f.replace('masjid-', 'sand-')
            g = Image.open(ground if os.path.exists(ground) else os.path.join(base, 'sand-noon.webp')).convert('RGBA').resize((m * 5, round(m * 1.21875)), Image.LANCZOS)
            layer = Image.new('RGBA', (w, h))
            layer.paste(g, (round(x - m * 3.5), round(foot - m * 0.64825)))
            card.alpha_composite(layer)
            layer = Image.new('RGBA', (w, h))
            layer.paste(im.resize((m, round(m * 1.0384)), Image.LANCZOS), (x, foot - round(m * 1.0384)))
            card.alpha_composite(layer)
            card.convert('RGB').save(os.path.join(base, 'lands', land + '.webp'), quality=82, method=6)
        return os.path.getsize(to)

    with ThreadPoolExecutor(8) as pool:
        print(sum(pool.map(one, sorted(glob.glob(os.path.join(SRC, '*_*.png'))))) // 1024, 'KB')
    sys.exit()


def tidy(im, far):
    """A cloud no larger than a chip reads as a flaw in the picture, not as cloud (overhead, where
    cloud is large, sooner still): it is taken out, and what stands
    about it (clear sky, or the high ice cloud) closes over the place. The far rows along the horizon are left alone."""
    import numpy as np
    from scipy import ndimage as nd
    px = np.asarray(im.convert('RGBA')).astype('float32')
    solid = px[..., 3] > (128 if far else 26)
    lab, n = nd.label(solid)
    if not n:
        return im
    area = nd.sum(solid, lab, range(1, n + 1))
    foot = [s[0].stop for s in nd.find_objects(lab)]
    least, high = im.width * im.height * 0.0011, im.height * (0.74 if far else 2)
    chips = np.isin(lab, [i + 1 for i in range(n) if foot[i] < high and area[i] < least * (6 if foot[i] < im.height * 0.45 else 1)])
    if not chips.any():
        return im
    gone = nd.binary_dilation(chips, iterations=max(4, im.width // 260))
    keep = (~gone).astype('float32')
    k = im.width / 90
    weight = nd.gaussian_filter(keep, k) + 1e-4
    a = px[..., 3] / 255
    fill_a = nd.gaussian_filter(np.where(solid, 0, a) * keep, k) / weight
    edge = nd.gaussian_filter(gone.astype('float32'), 1.5)
    edge = np.maximum(edge, gone)
    px[..., 3] = 255 * (a * (1 - edge) + fill_a * edge)
    return Image.fromarray(px.clip(0, 255).astype('uint8'), 'RGBA')


OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web', 'img', {'notebook': 'desk', 'sections': 'desk', 'today': 'today', 'friday': 'today', 'lantern': 'ramadan', 'greet': 'greet'}[KIND])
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
        if name.startswith('cloud') and 'storm' not in name:
            im = tidy(im, name.endswith('far'))
        # the land in the rain and under snow is laid over the land of the hour, a little smaller
        land = name.startswith('sand') and name.split('-')[1][:3] in ('wet', 'mir', 'sno')
        w, h, q = (2000, 488, 70) if land else (2400, 585, 72) if name[:4] in ('sand', 'cour') else (2000, 800, 64) if name.endswith('near') else (1700, 680, 50) if name.endswith('far') else (960, 996, 82)
    elif KIND == 'lantern':
        im, q = im.convert('RGBA'), 84
        # cut close: lamps.css places them by these proportions
        box, (w, h) = {'tas': ((18, 26, 122, 350), (52, 162)), 'cha': ((0, 0, 120, 240), (36, 72))}.get(name[:3], ((48, 56, 272, 504), (176, 352)))
        im = im.crop(box)
    elif KIND == 'greet':
        im, w, h, q = im.convert('RGB'), 1080, 1080, 74
        if os.environ.get('XL'):
            w, h, q, name = im.width, im.height, 72 if im.width > 2400 else 80, name + '-xl'
    elif KIND == 'friday':
        im, w, h, q, name = im.convert('RGB'), 900, 600, 78, 'friday-' + name
    to = os.path.join(OUT, name + '.webp')
    im.resize((w, h), Image.LANCZOS).save(to, quality=q, method=6, alpha_quality=80)
    print(os.path.basename(to), os.path.getsize(to) // 1024, 'KB')
