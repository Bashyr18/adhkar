"""The app's own wallpapers, small enough to stand in the film: python walls.py WALLPAPERS_DIR build/field
WALLPAPERS_DIR has a folder for each kind of screen, as they are kept in dist/. Writes app/wall-phone and so on, as if they had been filmed: 30 a second, each screen changing its picture twice, one after the other."""
import glob, os, sys
from PIL import Image

SHOWN = {
    # the app's folder, how wide to how high the screen is, and what it shows one after the other
    "phone": ("Phone", 9 / 20, ("New moon", "Sujud", "Lantern")),
    "tablet": ("Tablet", 4 / 3, ("Fajr", "Rain", "New moon")),
    "laptop": ("Desktop", 16 / 9, ("Full moon", "Sahel", "Earth")),
}
LONG, FADE = 6.3, 0.8
CHANGE = (2.35, 4.05)  # seconds from the clip's start; each screen a little after the one before
for i, (kind, (where, shape, names)) in enumerate(SHOWN.items()):
    high = {"phone": 1200, "tablet": 1080, "laptop": 1080}[kind]
    got = []
    for n in names:
        im = Image.open(os.path.join(glob.glob(os.path.join(sys.argv[1], where + "*"))[0], n + ".jpg")).convert("RGB")
        w, h = min(im.width, round(im.height * shape)), min(im.height, round(im.width / shape))
        x, y = (im.width - w) // 2, (im.height - h) // 2
        got.append(im.crop((x, y, x + w, y + h)).resize((round(high * shape), high), Image.LANCZOS))
    out = os.path.join(sys.argv[2], "app", "wall-" + {"laptop": "desk"}.get(kind, kind))
    os.makedirs(out, exist_ok=True)
    for f in range(round(LONG * 30)):
        t, k, u = f / 30 - i * 0.14, 0, 0.0
        for c in CHANGE:
            if t >= c + FADE:
                k += 1
            elif t > c:
                u = (t - c) / FADE
        im = Image.blend(got[k], got[k + 1], u * u * (3 - 2 * u)) if u else got[k]
        im.save(os.path.join(out, f"{f:04d}.jpg"), quality=95, subsampling=0)
