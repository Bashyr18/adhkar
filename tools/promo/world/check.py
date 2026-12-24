"""Looks over a filmed scene frame by frame: python check.py FRAMES_DIR OUT.jpg [from] [to]

Measures what an eye would catch: a frame missing, repeated, black or blown out, a jump in light, a jump in the picture.
Then lays out twelve frames, and the crops with the most detail at full size, to be looked at by a person."""

import os
import sys

import numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

d, out = sys.argv[1], sys.argv[2]
names = sorted(f for f in os.listdir(d) if f.endswith(".jpg"))
lo, hi = (int(sys.argv[3]) if len(sys.argv) > 3 else 0), (int(sys.argv[4]) if len(sys.argv) > 4 else 10**9)
names = [f for f in names if lo <= int(f[:5]) <= hi]


def small(f):
    im = Image.open(os.path.join(d, f)).convert("RGB")
    im.draft("RGB", (640, 640))
    return np.asarray(im.resize((320, 180 if im.width > im.height else 568), Image.BOX), np.float32)


with ThreadPoolExecutor(4) as pool:
    S = list(pool.map(small, names))
at = [int(f[:5]) for f in names]
light = np.array([s.mean() for s in S])
clip = np.array([(s.min(2) > 250).mean() for s in S])
dark = np.array([(s.max(2) < 6).mean() for s in S])
step = np.array([0.0] + [np.abs(a - b).mean() for a, b in zip(S, S[1:])])
flag = []
for a, b in zip(at, at[1:]):
    if b != a + 1:
        flag.append((a, f"missing {a + 1}..{b - 1}"))
for i in range(1, len(S)):
    near = np.median(np.r_[step[max(1, i - 6) : i], step[i + 1 : i + 7]]) if len(S) > 3 else 0
    if step[i] < 0.02:
        flag.append((at[i], "the same as the one before"))
    if step[i] > max(3 * near, near + 2.5):
        flag.append((at[i], f"jump {step[i]:.1f} where its neighbours move {near:.1f}"))
    if 0 < i < len(S) - 1:
        blip = light[i] - (light[i - 1] + light[i + 1]) / 2
        if abs(blip) > 1.2:
            flag.append((at[i], f"flicker {blip:+.1f}"))
for i in range(len(S)):
    if clip[i] > 0.25:
        flag.append((at[i], f"blown out {clip[i]:.0%}"))
    if dark[i] > 0.6:
        flag.append((at[i], f"black {dark[i]:.0%}"))
print(f"{d} {len(S)} frames {at[0]}..{at[-1]}, light {light.min():.0f}..{light.max():.0f}, step {np.median(step):.2f}")
for f in flag[:40]:
    print("  ", *f)
print("  ", len(flag), "to look at")

pick = [names[int(k)] for k in np.linspace(0, len(names) - 1, 12)]
ims = [Image.open(os.path.join(d, f)).convert("RGB") for f in pick]
W, H = ims[0].size
w = 640 if W > H else 360
h = w * H // W
sheet = Image.new("RGB", (w * 4, h * 3))
for i, im in enumerate(ims):
    sheet.paste(im.resize((w, h), Image.LANCZOS), (i % 4 * w, i // 4 * h))
sheet.save(out, quality=90)
C = 640
crops = Image.new("RGB", (C * 4, C * 2))
for i, im in enumerate(ims[1::3] + ims[2::3]):
    g = np.asarray(im.convert("L"), np.float32)
    e = np.abs(np.diff(g, axis=0))[:, :-1] + np.abs(np.diff(g, axis=1))[:-1]
    best = max(((e[y : y + C, x : x + C].mean(), x, y) for y in range(0, H - C + 1, 160) for x in range(0, W - C + 1, 160)))
    crops.paste(im.crop((best[1], best[2], best[1] + C, best[2] + C)), (i % 4 * C, i // 4 * C))
crops.save(out.replace(".jpg", "-near.jpg"), quality=92)
