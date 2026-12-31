"""The app's own wallpapers, small enough to stand in the film: python walls.py WALLPAPERS_DIR build/field
WALLPAPERS_DIR has a folder for each kind of screen, as they are kept in dist/. Writes walls/phone-0.png and so on: a picture for each screen, three times over."""
import glob, os, sys
from PIL import Image

SHOWN = {
    # the app's folder, how wide to how high the screen is, and what it shows one after the other
    "phone": ("Phone", 9 / 20, ("New moon", "Sujud", "Lantern")),
    "tablet": ("Tablet", 4 / 3, ("Fajr", "Rain", "New moon")),
    "laptop": ("Desktop", 16 / 9, ("Full moon", "Sahel", "Earth")),
}
HIGH = 750
os.makedirs(os.path.join(sys.argv[2], "walls"), exist_ok=True)
for kind, (where, shape, names) in SHOWN.items():
    for k, n in enumerate(names):
        im = Image.open(os.path.join(glob.glob(os.path.join(sys.argv[1], where + "*"))[0], n + ".jpg")).convert("RGB")
        w, h = min(im.width, round(im.height * shape)), min(im.height, round(im.width / shape))
        x, y = (im.width - w) // 2, (im.height - h) // 2
        im.crop((x, y, x + w, y + h)).resize((round(HIGH * shape), HIGH), Image.LANCZOS).save(os.path.join(sys.argv[2], "walls", f"{kind}-{k}.png"))
