"""The guide's picture of three widgets on a home screen: the prayer times, the page of the Qurʾān and the passages for
prayer, each cut from a screenshot of a phone 1080 wide at 2.625. The dusk behind them is painted here.
Usage: python tools/widget-picture.py <home1.png:x,y> <home2.png:x,y> <home2.png:x,y> <out.webp> [ar]
  x,y is the top corner of the widget in the screenshot; every one is 944 x 584"""
import glob, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

cuts, out, ar = sys.argv[1:4], sys.argv[4], 'ar' in sys.argv[5:]
S, W, H = 2, 720, 1491
y = np.linspace(0, 1, H)[:, None]
stops = [(0, (24, 34, 66)), (.45, (74, 74, 118)), (.74, (166, 122, 132)), (.9, (206, 158, 136)), (1, (150, 112, 112))]
a = np.zeros((H, W, 3))
for c in range(3):
    a[:, :, c] = np.interp(y[:, 0], [s[0] for s in stops], [s[1][c] for s in stops])[:, None]
x = np.arange(W)
for k, (b, amp, col) in enumerate([(.80, 34, (112, 86, 112)), (.87, 28, (74, 58, 88)), (.94, 22, (40, 34, 58))]):
    r = b * H + amp * np.sin(x / (150 - k * 20) + k * 2.1) + amp * .4 * np.sin(x / (57 + k * 9) + k)
    m = np.clip((np.arange(H)[:, None] - r[None, :]) / 3, 0, 1)[:, :, None]
    a = a * (1 - m) + np.array(col) * m
im = Image.fromarray((a + np.random.default_rng(1).normal(0, .8, a.shape)).clip(0, 255).astype('uint8')).convert('RGBA')


def put(cut, y):
    file, at = cut.rsplit(':', 1)
    x0, y0 = map(int, at.split(','))
    p = Image.open(file).convert('RGBA').crop((x0, y0, x0 + 944, y0 + 584))
    mask = Image.new('L', (944 * 4, 584 * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, 944 * 4 - 1, 584 * 4 - 1), 73 * 4, fill=255)
    p.putalpha(mask.resize(p.size, Image.LANCZOS))
    p = p.resize((656, round(584 * 656 / 944)), Image.LANCZOS)
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0))
    sh.paste((10, 8, 24, 120), (32, y + 12), p.getchannel('A'))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(16)))
    im.alpha_composite(p, (32, y))


for i, cut in enumerate(cuts):
    put(cut, 108 + i * 436)

bar = Image.new('RGBA', im.size, (0, 0, 0, 0))
d = ImageDraw.Draw(bar)
f = ImageFont.truetype(glob.glob(os.environ.get('WINDIR', 'C:/Windows') + '/Fonts/seguisb.ttf')[0], 27)
if ar:
    d.text((680, 28), '٧:٤٢', font=f, fill=(255, 255, 255, 235), anchor='ra')
else:
    d.text((40, 28), '7:42', font=f, fill=(255, 255, 255, 235))
o = -560 if ar else 0  # signal and battery
for k in range(4):
    d.rounded_rectangle((600 + o + k * 9, 46 - k * 5, 605 + o + k * 9, 52), 2, fill=(255, 255, 255, 235))
d.rounded_rectangle((650 + o, 34, 684 + o, 52), 5, outline=(255, 255, 255, 220), width=2)
d.rounded_rectangle((654 + o, 38, 676 + o, 48), 2, fill=(255, 255, 255, 235))
d.rounded_rectangle((686 + o, 39, 689 + o, 47), 1, fill=(255, 255, 255, 200))
for k in range(3):
    d.ellipse((336 + k * 16 + 4, 1420, 344 + k * 16 + 4, 1428), fill=(255, 255, 255, 235 if k == 1 else 100))
d.rounded_rectangle((260, 1466, 460, 1472), 3, fill=(255, 255, 255, 200))
im.alpha_composite(bar)
im.convert('RGB').save(out, quality=90, method=6)
print(out, os.path.getsize(out) // 1024, 'KB')
