"""Packs the fifteen wallpapers (tools/art/wallpapers.py) for the app: the pictures, and small ones to look at.
    python tools/art/wallpapers-pack.py [quality]"""
import glob, os, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
SRC, OUT = os.path.join(ROOT, "build", "wall", "clean"), os.path.join(ROOT, "web", "img", "wall")
Q = int(sys.argv[1]) if len(sys.argv) > 1 else 83
VIEW = {"phone": (1080, 2400), "tablet": (1200, 1200), "desk": (1600, 900)}
os.makedirs(os.path.join(OUT, "view"), exist_ok=True)


def pack(f):
    n = os.path.basename(f)[:-4]
    im = Image.open(f).convert("RGB")
    im.save(os.path.join(OUT, n + ".webp"), quality=Q, method=6, use_sharp_yuv=True)
    im.resize(VIEW[n.split("-")[1]], Image.LANCZOS).save(os.path.join(OUT, "view", n + ".webp"), quality=64 if n.startswith("sujud") else 84, method=6)
    return n, os.path.getsize(os.path.join(OUT, n + ".webp")) // 1024, os.path.getsize(os.path.join(OUT, "view", n + ".webp")) // 1024


if __name__ == "__main__":
    fs = [f for f in sorted(glob.glob(os.path.join(SRC, "*.png"))) if not os.path.exists(os.path.join(OUT, os.path.basename(f)[:-4] + ".webp"))]
    with ThreadPoolExecutor(2) as ex:
        for r in ex.map(pack, fs):
            print(*r)
