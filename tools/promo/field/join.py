"""Joins The Field's moving test: python join.py FRAMES_DIR TYPED_DIR SOUND.wav OUT.mp4
The three moves one after another, and over the second the app's own search, cut from its screens (typed.js) and nothing drawn."""
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

F, T, SND, OUT = sys.argv[1:]
FPS, LEAD = 30, 360
first = Image.open(os.path.join(F, "down", "00360.jpg"))
W, H = first.size
Z = W / 1280
SAYS = json.load(open(os.path.join(T, "../typed.json"), encoding="utf8"))
WHEN = [0.45, 1.2, 1.5, 2.05, 2.55, 3.0, 3.4, 3.7, 3.95, 4.25, 4.52, 4.78, 5.05, 5.2, 5.35, 5.6, 5.85, 6.05, 6.2, 6.35]
PX = 4


def cut(i, k):
    """part k of screen i (0 the count of verses, 1 the field), on nothing, with the corners it has in the app"""
    x, y, w, h = SAYS[i]["at"][k]
    im = Image.open(os.path.join(T, f"{i:02d}.png")).convert("RGB").crop([round(v * PX) for v in (x, y, x + w, y + h)])
    m = Image.new("L", im.size)
    ImageDraw.Draw(m).rounded_rectangle([1, 1, im.width - 2, im.height - 2], im.height // 2, fill=255)
    im.putalpha(m)
    s = 1.42 * Z / PX
    return im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)


PANEL = []
for i in range(len(WHEN)):
    p = Image.new("RGBA", (W, H))
    f = cut(i, 1)
    p.alpha_composite(f, ((W - f.width) // 2, round(54 * Z)))
    if i >= 2:
        c = cut(i, 0)
        p.alpha_composite(c, ((W - c.width) // 2, round(54 * Z) + f.height + round(12 * Z)))
    # it stands a little in front of the sky
    a = p.getchannel("A").filter(ImageFilter.GaussianBlur(18 * Z))
    q = Image.new("RGBA", (W, H))
    q.putalpha(a.point(lambda v: v * 0.55))
    q.alpha_composite(p)
    PANEL.append(np.asarray(q, np.float32) / 255)
ease = lambda u: (lambda v: v * v * (3 - 2 * v))(min(1, max(0, u)))


def over(a, t):
    g = ease((t - WHEN[0]) / 0.45) * (1 - ease((t - 7.6) / 0.6))
    if g <= 0:
        return a
    i = max(k for k, w in enumerate(WHEN) if t >= w)
    n = PANEL[i]
    m = n[..., 3:] * g
    return a * (1 - m) + n[..., :3] * 255 * m


ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", SND, "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-vf", "scale=out_color_matrix=bt709", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
SOFT = 0.45
for name, secs in (("down", 11.0), ("search", 11.6), ("up", 10.8)):
    n = round(secs * FPS)
    for i in range(n):
        t = i / FPS
        a = np.asarray(Image.open(os.path.join(F, name, f"{LEAD + i:05d}.jpg")), np.float32)
        if name == "search":
            a = over(a, t)
        g = min(1 if name == "down" else ease((t + 0.03) / SOFT), 1 if name == "up" and t < secs - 0.6 else ease((secs - t) / SOFT))
        ff.stdin.write(np.clip(a * g + 0.5, 0, 255).astype(np.uint8).tobytes())
    if name != "up":
        for _ in range(6 if name == "down" else 6):
            ff.stdin.write(bytes(W * H * 3))
ff.stdin.close()
sys.exit(ff.wait())
