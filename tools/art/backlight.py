"""The near cloud with the light behind it (web/js/cover.js, web/sky.css .sk-rim), and how thick it is from place to place.

A cloud before the sun is lit from behind: where it is thin the light comes through and its edge burns, where it is deep it
goes grey. Both are worked out from the cloud's own thickness, so they lie on it to the pixel.

    python -I tools/art/backlight.py        writes web/img/today/cloud-back-{noon,set}.webp and the table in web/js/cover.js
"""
import re
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'web' / 'img' / 'today'
COLS, TOP, ROWS = 250, 12, 22  # the table: 250 across; rows 12 to 33 of 40 down, where there is cloud at all


def wrap(a, f, pad=200):
    """the strip meets its own end, so what is worked out from its neighbours must go round it"""
    return f(np.hstack([a[:, -pad:], a, a[:, :pad]]))[:, pad:-pad]


a = np.asarray(Image.open(ART / 'cloud-noon-near.webp').getchannel('A')).astype(float) / 255
# how far in from its edge, and how much cloud the light has to pass
inside = wrap(a, lambda x: nd.distance_transform_edt(x > 0.45))
deep = wrap(np.clip(inside / 70, 0, 1), lambda x: nd.gaussian_filter(x, 7))
tau = -np.log(1 - np.clip(a, 0, 0.995) * 0.97)
edge = np.clip(tau * np.exp(1 - tau), 0, 1) * (a > 0.02)  # thin cloud: most light where it is neither clear nor deep
edge = np.maximum(edge * 0.95, np.exp(-inside / 7) * (a > 0.45))
body = np.exp(-inside / 30) * 0.5 * (a > 0.45)
light = np.clip(np.maximum(edge, body), 0, 1) * np.clip((a - 0.12) / 0.3, 0, 1)
shade = np.clip(deep, 0, 1) ** 1.3 * 0.62 * a

for name, bright, dim in (('noon', (255, 253, 244), (112, 124, 148)), ('set', (255, 214, 150), (116, 82, 96))):
    alpha = light + shade * (1 - light)
    rgb = np.zeros(a.shape + (3,))
    for i in range(3):
        rgb[..., i] = (bright[i] * light + dim[i] * shade * (1 - light)) / np.maximum(alpha, 1e-4)
    out = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).round().astype('uint8')
    im = Image.fromarray(out, 'RGBA').resize((1200, 480), Image.LANCZOS)
    im.save(ART / f'cloud-back-{name}.webp', quality=66, alpha_quality=70, method=6)
    print(name, (ART / f'cloud-back-{name}.webp').stat().st_size // 1024, 'KB')

# how much of the sun's disc it hides, from 0 to f
disc = wrap(a, lambda x: nd.gaussian_filter(x, 18))
ys = (np.arange(TOP, TOP + ROWS) + 0.5) * 20
xs = (np.arange(COLS) + 0.5) * 8
table = '\n'.join(''.join('%x' % round(disc[int(y), int(x)] * 15) for x in xs) for y in ys)
js = ROOT / 'web' / 'js' / 'cover.js'
if js.exists():
    src = js.read_text(encoding='utf-8')
    rows = ' +\n      '.join("'" + r + "'" for r in table.split('\n'))
    new = re.sub(r"(/\* table \*/).*?(/\* end \*/|;\n)", lambda m: m.group(1) + '\n      ' + rows + '\n      ' + m.group(2), src, flags=re.S)
    js.write_text(new, encoding='utf-8', newline='\n')
