"""Lays filmed lands over one another by their fronts, as film.js does, so that a join can be judged before the whole film
is put together: python join.py WORLD_DIR OUT_DIR FROM TO [LEAD] [FPS]   (seconds of the story clock)"""
import os
import re
import sys

import numpy as np
from PIL import Image

src, out, a, b = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
lead, fps = float(sys.argv[5]) if len(sys.argv) > 5 else 12, int(sys.argv[6]) if len(sys.argv) > 6 else 30
page = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../film.js"), encoding="utf-8").read()
parts = page[page.index("const PARTS = [") :]
order = re.findall(r"\['(\w+)',", parts[: parts.index("];")])
os.makedirs(out, exist_ok=True)
for i in range(round((a + lead) * fps), round((b + lead) * fps)):
    n = f"{i:05d}.jpg"
    have = [d for d in order if os.path.exists(f"{src}/{d}/{n}")]
    if not have:
        print("no picture of", i)
        continue
    im = np.asarray(Image.open(f"{src}/{have[0]}/{n}")).astype("f4")
    for x, y in zip(have, have[1:]):
        m = f"{src}/{x}-front/{n}"
        if os.path.exists(m):
            w = np.asarray(Image.open(m).convert("L")).astype("f4")[..., None] / 255
            im = im * (1 - w) + np.asarray(Image.open(f"{src}/{y}/{n}")).astype("f4") * w
    Image.fromarray(im.clip(0, 255).astype("u1")).save(f"{out}/{n}", quality=95)
