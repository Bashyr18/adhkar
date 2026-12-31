"""Lays the whole film together: python whole.py WORLD_DIR APP_DIR SOUND.wav OUT.mp4 [from to]     (… --still t,t OUT-%.png)
WORLD_DIR holds one folder of frames for each piece (world/whole.js), and glass/ from glass-shots.js. The app, the words and the way they
are laid are film.py's own; here is only what stands where on the longer clock. SMALL=3 FPS=15 for a draft: a third of the size."""
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
FPS, SMALL = int(os.environ.get("FPS", 30)), int(os.environ.get("SMALL", 1))
# (the hands of the Pool read this file again, with what is left in argv: it is put back as it was)
world = sys.argv[1]
sys.argv[1] = os.path.join(world, "film")
exec(compile(open(os.path.join(HERE, "film.py"), encoding="utf8").read().split('if __name__ == "__main__":')[0].replace("FPS, LEAD, END = 30, 360, 92.0", f"FPS, LEAD, END = {FPS}, {12 * FPS}, 92.0").replace("Z = W / 1280", f"W, H = W // {SMALL}, H // {SMALL}\nZ = W / 1280"), "film.py", "exec"))

sys.argv[1] = world
RIVER, PLAIN, HOME, END = 36.1, 53.9, 108.2, 210.5
# piece, its own clock is so far behind, from, to, and how it comes over the one before: seconds of a slow passing over (only where both are
# out of focus or in cloud), or "front": the change itself comes down the valley
PIECES = [
    ("film", 0, 0, 20.05, 0),
    ("dusk", 0, 20.0, 25.4, 0),
    ("java", RIVER, 24.5, 49.08, 0.9),
    ("samarkand", RIVER, 48.26, 60.64, "front"),
    ("istanbul", RIVER, 59.7, 72.05, "front"),
    ("glass", RIVER, 72.0, 82.8, 0),
    ("plain", 0, 82.8, 119.4, 0),
    ("dusk2", 0, 117.0, 126.9, "front"),
    ("toronto2", 0, 125.0, 131.4, "front"),
    ("timbuktu2", 0, 129.5, 135.9, "front"),
    ("lahore2", 0, 134.0, 140.4, "front"),
    ("zanzibar2", 0, 138.5, 145.0, "front"),
    ("north2", 0, 142.9, 156.95, "front"),
    ("world", 0, 156.5, 169.4, 0.45),
    ("home", 0, 169.4, 175.5, 0),
    ("wheat", 0, 174.8, 180.7, 0.7),
    ("film", HOME, 180.7, END, 0),
]
CLOUD = (175.1, 0.5)  # the last cloud we come down through
P = {p[0]: p for p in PARTS}
at = lambda name, d, **k: tuple(k.get(q, v) for q, v in zip(("name", "clip", "on", "off", "x", "y", "w", "kind"), (P[name][0], P[name][1] + d, P[name][2] + d, P[name][3] + d) + P[name][4:]))
PARTS = [
    at("phrase", 0), at("count", 0), at("day", 0, off=19.62),
    at("pages", PLAIN, off=91.1),
    ("plan", 87.3, 87.5, 91.1, 292, 268, 400, None),
    at("verse", PLAIN),
    ("ask", 111.5, 111.6, 114.1, 316, 140, 440, None),
    ("answer", 112.7, 112.9, 114.1, 316, 292, 440, None),
    at("road", 0, clip=130.8, on=131.2, off=134.1),
    at("qibla", 0, clip=135.4, on=135.7, off=139.2),
    ("rest", 139.6, 139.8, 143.3, 1010, 226, 390, None),
    ("tick", 180.0, 180.2, 182.7, 330, 262, 470, None),
]
# the devices that stand in the film: from when, till when (stages.js; stage.js drew them, as large as the film)
STAGE = [("everywhere", 19.2, 25.35), ("ramadan", 105.0, 111.45), ("answer", 113.6, 119.1), ("iftar", 119.2, 124.6), ("print", 126.1, 130.5), ("walls", 146.6, 152.75), ("end", 194.2, 210.6)]
ASK_AT = ASK + PLAIN
SAID = [
    (0, 8.6, 14.4), (1, 15.4, 19.5), (11, 20.6, 23.9), (2, 75.2, 79.6), (3, 85.1, 90.8), (4, 106.3, 111.0), (5, 111.8, 114.8),
    (6, 115.3, 118.7), (12, 119.9, 124.1), (8, 126.8, 129.9), (9, 131.4, 139.2), (7, 139.9, 143.2), (10, 147.4, 152.3),
]
# each land's name and its own time, small, at the lower right
NAMED = [("Jakarta", 42.0, 47.0), ("Samarkand", 53.3, 56.0), ("Istanbul", 61.3, 69.5), ("Cairo", 120.6, 124.6), ("Toronto", 127.2, 129.4), ("Timbuktu", 131.8, 133.9), ("Lahore", 136.2, 138.4), ("Zanzibar", 140.8, 142.8), ("Trondheim", 146.4, 152.6)]
MIDDLE = [("cities", 158.3, 161.2, 590), ("line", 161.7, 165.2, 380), ("hadith", 165.6, 171.0, 380)]
TITLE_AT = 203.4


@lru_cache(2)
def picture(path):
    im = Image.open(path)
    if SMALL > 1:
        im.draft("RGB", (W, H))
        im = im.convert("RGB").resize((W, H), Image.LANCZOS)
    return np.asarray(im.convert("RGB"), np.float32) / 255


@lru_cache(None)
def frames(name):
    return sorted(int(f[:-4]) for f in os.listdir(os.path.join(world, name)) if f.endswith(".jpg"))


def piece(name, back, t, kind=""):
    n = round((t - back) * FPS) + LEAD
    have = frames(name)
    n = min(max(n, have[0]), have[-1])
    f = os.path.join(world, name + kind, f"{n:05d}.jpg")
    if not os.path.exists(f):
        raise SystemExit(f"{t:.2f}: {f} is not there")
    return picture(f)


@lru_cache(None)
def vapour():
    """soft shapes, large and small"""
    r, v = np.random.default_rng(7), np.zeros((512, 512), np.float32)
    f = np.hypot(*np.meshgrid(np.fft.fftfreq(512), np.fft.fftfreq(512)))
    v = np.fft.ifft2(np.fft.fft2(r.standard_normal((512, 512))) / np.maximum(f, 1 / 512) ** 1.7).real
    lo, hi = np.percentile(v, (4, 96))
    return ((v - lo) / (hi - lo)).astype(np.float32)


@lru_cache(2)
def mist(t):
    """it comes up at us and parts"""
    q = 300 * 0.62 ** ((t - CLOUD[0]) / CLOUD[1] + 1)
    h = q * H / W
    im = Image.fromarray(vapour(), "F").resize((W, H), Image.BICUBIC, box=(256 - q / 2, 256 - h / 2, 256 + q / 2, 256 + h / 2))
    return np.clip(np.asarray(im, np.float32), 0, 1)


def cloud(t):
    """night above it, morning under it"""
    k = ease((t - CLOUD[0]) / CLOUD[1] / 1.5 + 0.5)
    c = np.array([0.10, 0.135, 0.21], np.float32) * (1 - k) + np.array([0.60, 0.49, 0.36], np.float32) * k
    return c * (0.5 + 1.0 * mist(t)[..., None])


def ground(t):
    on = [p for p in PIECES if p[2] <= t < p[3]]
    a = piece(on[0][0], on[0][1], t)
    for was, now in zip(on, on[1:]):
        b = piece(now[0], now[1], t)
        g = piece(was[0], was[1], t, "-front")[..., :1] if now[4] == "front" else ease((t - now[2]) / now[4]) if now[4] else 1.0
        a = a * (1 - g) + b * g
    a = a.copy()
    u = abs(t - CLOUD[0]) / CLOUD[1]
    if u < 1:
        a += (cloud(t) - a) * np.clip(ease((1 - u) * 1.3) * 1.35 - 0.35 * mist(t)[..., None], 0, 1)
    return a


@lru_cache(None)
def named(n):
    im = Image.open(os.path.join(A, "words", n + ".png")).convert("RGBa")
    p = arr(im.resize((round(im.width * Z / 3), round(im.height * Z / 3)), Image.LANCZOS).convert("RGBA"))
    return p, glow(p, 9 * Z, 0.5), glow(p, 2.2 * Z, 0.4)


@lru_cache(None)
def hush(y):
    """the lights behind what is read there go down"""
    v, u = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.hypot((u - W / 2) / (560 * Z), (v - y * Z) / (240 * Z))
    return np.clip(1.25 - d, 0, 1)[..., None] ** 1.2 * 0.85


def put(a, p, x, y, g):
    dark(a, p[1], x, y, g)
    dark(a, p[2], x, y, g)
    lay(a, p[0], x, y, g)


@lru_cache(None)
def said(n):
    """a line in its words, each with where its middle is: they come one after the other"""
    p = word(n)[0]
    c = [0] + [round((x - 4.5) * Z) for x in json.load(open(os.path.join(A, "words", "at.json")))[n][1:]] + [p.shape[1]]
    return [((q := p[:, a:b]), glow(q, 9 * Z, 0.5), glow(q, 2.2 * Z, 0.4), (a + b) / 2) for a, b in zip(c, c[1:])]


def stage(a, t):
    for name, on, off in STAGE:
        if not on <= t < off:
            continue
        im = Image.open(os.path.join(A, "stage", name, f"{round((t - on) * 30):05d}.png")).convert("RGBa")
        if im.size != (W, H):
            im = im.resize((W, H), Image.LANCZOS)
        box = im.getbbox()
        if not box:
            continue
        p = np.asarray(im, np.float32) / 255
        # what stands in front of the land takes from its light: a wide soft dark, a little lower than itself
        q = 8
        m = im.getchannel(3).resize((W // q, H // q), Image.BOX)
        m = Image.fromarray(np.roll(np.asarray(m.filter(ImageFilter.GaussianBlur(26 * Z / q))), round(12 * Z / q), 0)).resize((W, H), Image.BICUBIC)
        a *= 1 - np.asarray(m, np.float32)[..., None] / 255 * 0.5
        a *= 1 - p[..., 3:]
        a += p[..., :3]


RISE = 194.3


@lru_cache(1)
def far():
    v, u = np.mgrid[0:H, 0:W].astype(np.float32)
    v, u = v / H, u / W
    warm = np.exp(-(((u - 0.42) / 0.42) ** 2 + ((v + 0.05) / 0.42) ** 2))[..., None] * np.array([0.300, 0.205, 0.095], np.float32)
    cool = np.exp(-(((u - 1.02) / 0.34) ** 2 + ((v - 0.9) / 0.5) ** 2))[..., None] * np.array([0.110, 0.070, 0.215], np.float32)
    # a grain finer than the steps of light, so that the dark has no rings in it
    return warm + cool + np.array([0.014, 0.014, 0.020], np.float32) + np.random.default_rng(5).uniform(-0.5, 0.5, (H, W, 1)).astype(np.float32) / 255


@lru_cache(1)
def room(i):
    b = Image.fromarray((np.clip(ground(i / FPS)[:: 3, :: 3], 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(20 * Z / 3))
    return np.asarray(b.resize((W, H), Image.BICUBIC), np.float32) / 255 * 0.26 + far()


def whole(i):
    t = i / FPS
    a = ground(t)
    if t >= RISE:
        # the room goes soft and dark behind what is held up in it, with a little of its own warmth left above
        k = ease((t - RISE) / 1.8)
        a += (room(i) - a) * k
    for name, clip, on, off, x, y, w, kind in PARTS:
        if not on <= t < off:
            continue
        g = ease((t - on) / 0.38) * ease((off - t) / 0.34)
        if g <= 0.002:
            continue
        up = (1 - out((t - on) / 0.55)) * 16 * Z
        k = int(round((t - clip) * 30))
        if name == "pages":
            turned(a, k, x * Z, y * Z + up, w, kind, g)
            continue
        p, r = cut(name, max(0, k), w, kind)
        if kind == "":
            dark(a, glow(p, 16 * Z, 0.62), x * Z, y * Z + up, g)
            dark(a, glow(p, 3 * Z, 0.4), x * Z, y * Z + up, g)
        elif kind == "dial":
            frosted(a, x * Z, y * Z + up, r, g)
        else:
            s, m = shade(p.shape[1], p.shape[0], r, 17 * Z, 0.55)
            dark(a, m, x * Z, y * Z + up, g)
        lay(a, p, x * Z, y * Z + up, g)
    stage(a, t)
    s = t - ASK_AT
    if WHEN[0] <= s < 7.9:
        g = ease((s - WHEN[0]) / 0.45) * (1 - ease((s - 7.4) / 0.5))
        top = 54 * Z
        for p in typed(max(k for k, v in enumerate(WHEN) if s >= v)):
            y = top + p.shape[0] / 2
            _, m = shade(p.shape[1], p.shape[0], p.shape[0] / 2, 17 * Z, 0.5)
            dark(a, m, W / 2, y, g)
            lay(a, p, W / 2, y, g)
            top += p.shape[0] + 12 * Z
    for n, on, off in SAID:
        if on <= t < off:
            for j, p in enumerate(said(n)):
                s = t - on - 0.09 * j
                if s > 0:
                    put(a, p, 64 * Z + p[3], 646 * Z + (1 - out(s / 0.75)) * 13 * Z, ease(s / 0.5) * ease((off - t) / 0.4))
    for n, on, off in NAMED:
        if on <= t < off:
            p = named("at-" + n)
            put(a, p, W - 64 * Z - p[0].shape[1] / 2, 650 * Z, ease((t - on) / 0.45) * ease((off - t) / 0.4))
    for n, on, off, y in MIDDLE:
        if on <= t < off:
            g = ease((t - on) / 0.7) * ease((off - t) / 0.5)
            a *= 1 - hush(y) * g
            put(a, named(n), W / 2, y * Z, g)
    if t >= TITLE_AT:
        p, _, _ = word("end")
        lay(a, p, 1096 * Z, 338 * Z + (1 - out((t - TITLE_AT) / 1.2)) * 12 * Z, ease((t - TITLE_AT) / 0.9))
    a *= ease((t + 0.05) / 0.5) * ease((END - t) / 1.4)
    return np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8).tobytes()


if __name__ == "__main__":
    if "--still" in sys.argv:
        i = sys.argv.index("--still")
        for t in sys.argv[i + 1].split(","):
            Image.frombytes("RGB", (W, H), whole(round(float(t) * FPS))).save(sys.argv[i + 2].replace("%", t))
        sys.exit()
    lo, hi = (float(v) for v in sys.argv[5:7]) if len(sys.argv) > 6 else (0, END)
    ff = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-ss", str(lo), "-i", SND]
        + f"-c:v libx264 -crf {os.environ.get('CRF', 16)} -preset medium -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf scale=out_color_matrix=bt709 -c:a aac -b:a 256k -shortest -movflags +faststart".split()
        + [OUT],
        stdin=subprocess.PIPE,
    )
    with Pool(int(os.environ.get("HANDS", 8))) as pool:
        for b in pool.imap(whole, range(round(lo * FPS), round(hi * FPS)), 4):
            ff.stdin.write(b)
    ff.stdin.close()
    sys.exit(ff.wait())
