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
    at("pages", PLAIN, off=91.1),
    ("plan", 87.3, 87.5, 91.1, 292, 268, 400, None),
    at("verse", PLAIN),
    ("month", 106.5, 106.7, 111.1, 254, 170, 330, None),
    ("fast", 106.9, 107.1, 111.1, 254, 368, 330, ""),
    ("night", 108.5, 108.8, 111.1, 254, 500, 330, None),
    ("ask", 111.5, 111.6, 114.1, 316, 140, 440, None),
    ("answer", 112.7, 112.9, 114.1, 316, 292, 440, None),
    ("open", 113.6, 113.7, 118.9, 960, 345, 276, "phone"),
    ("rest", 119.4, 119.5, 124.2, 1040, 312, 390, None),
    ("print", 126.2, 126.4, 130.2, 985, 316, 260, "phone"),
    at("road", 0, clip=130.8, on=131.2, off=134.1),
    at("qibla", 0, clip=135.4, on=135.7, off=139.2),
    ("tick", 180.0, 180.2, 182.7, 330, 262, 470, None),
]
# the page leaves the app where it stands in it (its own pixels), and is paper
SHEET = dict(on=127.65, off=130.4, x=199.6, y=372.2, w=336.6, to=(520, 322), wide=392, turn=-3.2)
# the pictures for every screen: what kind, from when, middle x, middle y; and when they change
SCREENS = [("phone", 146.8, 211, 196), ("tablet", 146.95, 461, 196), ("laptop", 147.1, 867, 196)]
CHANGE, GONE, TALL = (148.75, 150.5), 152.5, 232
ASK_AT = ASK + PLAIN
SAID = [
    (0, 8.6, 14.4), (1, 15.4, 21.6), (2, 75.2, 79.6), (3, 85.1, 90.8), (4, 107.1, 110.9), (5, 111.8, 114.8),
    (6, 115.3, 118.7), (7, 119.8, 124.2), (8, 126.8, 129.9), (9, 131.4, 141.6), (10, 147.2, 152.4),
]
# each land's name and its own time, small, at the lower right
NAMED = [("Jakarta", 42.0, 47.0), ("Samarkand", 53.3, 56.0), ("Istanbul", 61.3, 69.5), ("Cairo", 120.6, 124.6), ("Toronto", 127.2, 129.4), ("Timbuktu", 131.8, 133.9), ("Lahore", 136.2, 138.4), ("Zanzibar", 140.8, 142.8), ("Trondheim", 146.4, 152.6)]
MIDDLE = [("cities", 158.3, 161.2, 590), ("line", 161.7, 165.2, 380), ("hadith", 165.6, 171.0, 380)]
TITLE_AT = 86.2 + HOME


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


@lru_cache(8)
def held(w, h, r):
    """the thin dark edge of the thing it is seen on, with a little light along its rim"""
    b = round(4.5 * Z)
    m = np.asarray(shape(w + 2 * b, h + 2 * b, r + b), np.float32) / 255
    e = max(1, round(0.9 * Z))
    n = np.zeros_like(m)
    n[e:-e, e:-e] = np.asarray(shape(w + 2 * b - 2 * e, h + 2 * b - 2 * e, r + b - e), np.float32) / 255
    c = 0.30 * (m - n) + 0.022 * n
    return np.dstack([c, c, c * 1.04, m])


def device(a, p, r, x, y, g):
    f = held(p.shape[1], p.shape[0], r)
    _, m = shade(f.shape[1], f.shape[0], r, 19 * Z, 0.55)
    dark(a, m, x, y, g)
    lay(a, f, x, y, g)
    lay(a, p, x, y, g)


@lru_cache(None)
def wall(kind, k):
    im = Image.open(os.path.join(A, "walls", f"{kind}-{k}.png")).convert("RGBA")
    h = round(TALL * Z)
    im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    r = round({"phone": 13, "tablet": 11, "laptop": 7}[kind] * Z)
    im.putalpha(shape(im.width, h, r))
    return arr(im), r


def screens(a, t):
    for i, (kind, on, x, y) in enumerate(SCREENS):
        if not on <= t < GONE:
            continue
        g = ease((t - on) / 0.5) * ease((GONE - t) / 0.4)
        k = sum(t >= c + i * 0.12 for c in CHANGE)
        p, r = wall(kind, k)
        if k:
            u = ease((t - CHANGE[k - 1] - i * 0.12) / 0.7)
            p = p if u >= 1 else wall(kind, k - 1)[0] * (1 - u) + p * u
        y = y * Z + (1 - out((t - on) / 0.7)) * 18 * Z
        device(a, p, r, x * Z, y, g)
        if kind == "laptop":
            f = np.zeros((round(7 * Z), round(p.shape[1] * 1.17), 4), np.float32)
            f[..., :3], f[..., 3] = np.linspace(0.34, 0.07, f.shape[0], dtype=np.float32)[:, None, None], 1
            f *= np.asarray(shape(f.shape[1], f.shape[0], round(3 * Z)), np.float32)[..., None] / 255
            lay(a, f, x * Z, y + p.shape[0] / 2 + 7.5 * Z, g)


@lru_cache(1)
def leaf():
    """the printed page itself, with nothing round it"""
    im = Image.open(os.path.join(A, "app", "paper", "0000.png")).convert("RGB")
    w = round(SHEET["wide"] * Z * 1.25)
    im = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
    q = Image.new("RGBa", (im.width + 8, im.height + 8))
    q.paste(im.convert("RGBA").convert("RGBa"), (4, 4))
    return q


def paper(a, t):
    """out of the app, nearer to us, and turned a little, as a page lies in the hand"""
    s = SHEET
    _, _, _, _, px, py, pw, _ = next(p for p in PARTS if p[0] == "print")
    c = pw / 400
    u, g = ease((t - s["on"] - 0.15) / 1.05), ease((t - s["on"]) / 0.12) * ease((s["off"] - t) / 0.34)
    x = (px + (s["x"] - 200) * c) * (1 - u) + s["to"][0] * u
    y = (py + (s["y"] - 430) * c) * (1 - u) + s["to"][1] * u - 26 * np.sin(np.pi * u)
    w, q = (s["w"] * c * (1 - u) + s["wide"] * u) * Z, leaf()
    k, r = (q.width - 8) / w, np.radians(s["turn"] * u)
    co, si = np.cos(r) * k, np.sin(r) * k
    n = round(np.hypot(w, w * 1.4143) / 2 + 60 * Z)
    x0, y0 = round(x * Z) - n, round(y * Z) - n
    dx, dy = x * Z - x0, y * Z - y0
    im = q.transform((2 * n, 2 * n), Image.AFFINE, (co, -si, q.width / 2 - co * dx + si * dy, si, co, q.height / 2 - si * dx - co * dy), Image.BICUBIC)
    m = np.asarray(im.getchannel(3).filter(ImageFilter.GaussianBlur((5 + 15 * u) * Z)), np.float32) / 255 * 0.5 * ease(u * 4)
    dark(a, m, x0 + n, y0 + n + (3 + 13 * u) * Z, g)
    p = np.array(im, np.float32) / 255
    p[..., :3] *= np.array([0.985, 0.965, 0.925], np.float32) * (1 - 0.06 * u)
    lay(a, p, x0 + n, y0 + n, g)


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
        if kind == "phone":
            p, r = cut(name, max(0, k), w, 38)
            device(a, p, round(r), x * Z, y * Z + up, g)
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
    if SHEET["on"] <= t < SHEET["off"]:
        paper(a, t)
    screens(a, t)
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
