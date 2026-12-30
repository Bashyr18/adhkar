"""Lays the whole film together: python whole.py WORLD_DIR APP_DIR SOUND.wav OUT.mp4 [from to]     (… --still t,t OUT-%.png)
WORLD_DIR holds one folder of frames for each piece (world/whole.js), and glass/ from glass-shots.js. The app, the words and the way they
are laid are film.py's own; here is only what stands where on the longer clock. FPS=15 for a draft."""
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
FPS = int(os.environ.get("FPS", 30))
# (the hands of the Pool read this file again, with what is left in argv: it is put back as it was)
world = sys.argv[1]
sys.argv[1] = os.path.join(world, "film")
exec(compile(open(os.path.join(HERE, "film.py"), encoding="utf8").read().split('if __name__ == "__main__":')[0].replace("FPS, LEAD, END = 30, 360, 92.0", f"FPS, LEAD, END = {FPS}, {12 * FPS}, 92.0"), "film.py", "exec"))

sys.argv[1] = world
RIVER, PLAIN, HOME, END = 36.1, 53.9, 108.2, 206.0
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
    at("phrase", 0), at("count", 0), at("day", 0),
    *(at(n, PLAIN) for n in ("pages", "verse", "month", "night", "ask", "answer")),
    at("rest", PLAIN, off=117.3),
    at("road", 0, clip=130.8, on=131.2, off=134.1),
    at("qibla", 0, clip=135.4, on=135.7, off=139.2),
    at("deed", HOME),
]
ASK_AT = ASK + PLAIN
SAID = [(0, 8.6, 14.4), (1, 15.4, 21.6), (2, 75.2, 79.6), (3, 31.2 + PLAIN, 36.2 + PLAIN), (4, 53.2 + PLAIN, 57 + PLAIN), (5, 57.9 + PLAIN, 61 + PLAIN), (6, 61.5 + PLAIN, 117.2), (7, 127.4, 141.6)]
# each land's name and its own time, small, at the lower right
NAMED = [("Jakarta", 42.0, 47.0), ("Samarkand", 53.3, 56.0), ("Istanbul", 61.3, 69.5), ("Cairo", 120.6, 124.6), ("Toronto", 127.2, 129.4), ("Timbuktu", 131.8, 133.9), ("Lahore", 136.2, 138.4), ("Zanzibar", 140.8, 142.8), ("Trondheim", 146.4, 152.6)]
MIDDLE = [("cities", 158.3, 161.2, 590), ("line", 161.7, 165.2, 380), ("hadith", 165.6, 171.0, 380)]
TITLE_AT = 86.2 + HOME


@lru_cache(2)
def picture(path):
    return np.asarray(Image.open(path).convert("RGB"), np.float32) / 255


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


def whole(i):
    t = i / FPS
    a = ground(t)
    if t >= TITLE_AT - 0.6:
        x = np.linspace(0, 1, W, dtype=np.float32)[None, :, None]
        a *= 1 - ease((t - TITLE_AT + 0.6) / 1.2) * (0.22 + 0.42 * np.clip((x - 0.46) / 0.3, 0, 1))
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
            p = word(n)
            put(a, p, 64 * Z + p[0].shape[1] / 2, 646 * Z + (1 - out((t - on) / 0.7)) * 8 * Z, ease((t - on) / 0.5) * ease((off - t) / 0.4))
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
        lay(a, p, 1100 * Z, 344 * Z + (1 - out((t - TITLE_AT) / 1.2)) * 12 * Z, ease((t - TITLE_AT) / 0.9))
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
