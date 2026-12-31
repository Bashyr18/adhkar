"""The sound of the whole film: python sound-whole.py RECORDINGS_DIR OUT.wav     (MUSIC=path: the maintainer's own copy, never committed)
One soundtrack from the first frame to the last. The plain keeps the sounds sound.py gave it, the journey keeps those of film-sound.py,
each moved to where it now stands. The song is there from the first second, near but not in front; it goes before the first word of the adhān,
and once the last one is over it comes back at the start of a line and sings on without a stop, to a breath of its own under the name.
While the rain's duʿāʾ and the verse stand to be read it goes on far off, under them, and comes near again.
Everything that is neither the adhān nor the song is kept a little under them, and most of all while the Qurʾān is searched."""
import json, os, re, sys, wave

HERE = os.path.dirname(os.path.abspath(__file__))
old = open(os.path.join(HERE, "../film-sound.py"), encoding="utf8").read()
new = open(os.path.join(HERE, "sound.py"), encoding="utf8").read()
CLOCK = json.load(open(os.path.join(HERE, "../../../build/field/clock.json")))
END_AT = 210.7
RIVER, PLAIN, HOME = 36.1, 53.9, 108.2  # what each part's own clock is behind the film's
exec(compile(old.split("# ---- the last of the night")[0].replace("48000, 12.0, 80.0", f"48000, 0.0, {END_AT}").replace("__file__", repr(os.path.join(HERE, "../film-sound.py"))), "film-sound.py", "exec"))
# from here HERE is tools/promo, as film-sound.py has it
exec(old[old.index("def under(") : old.index("# the places step back")])
exec(new[new.index("def again(") : new.index("R = np.random")])
R = np.random.default_rng(33)
D, S, U, LAST = 0.0, CLOCK["ask"], CLOCK["off"], 97.2
plain_put, SHIFT, LOUD = put, 0.0, 1.0


def put(x, at, to=None):
    plain_put(x * LOUD, at + SHIFT, to)


def part(src, a, b, shift, loud):
    global SHIFT, LOUD
    SHIFT, LOUD = shift, db(loud)
    exec(compile(src[src.index(a) : src.index(b)], a, "exec"), globals())
    SHIFT, LOUD = 0.0, 1.0


FIELD = 7.0
part(new, "# ---- the fall.", "# ---- rain: heard", 0, FIELD)
part(old, "# ---- the last of the night", "# ---- the nasheed", RIVER, 0)
part(old, "# ---- Samarkand: birds", "# ---- dusk in Cairo", RIVER, 0)
part(new, "for t, r, p in ((30.3", "# ---- the road: air", PLAIN, FIELD)
part(new, "# ---- one ear of wheat", "hits, _ = under(hits", HOME, FIELD)

# ---- in Fez the light goes; insects; then the first stars, and nothing
# (never nothing: the far river of the next land is there under the hush, until the call)
bed("foreststream", 24.2, 29.6, [[24.2, -50], [25.6, -39], [27.8, -39], [29.6, -54]], start=140, lo=170, hi=2600, fin=1, fout=1.4, pan=0.2)
bed("crickets", 21.6, 26.4, [[21.6, -52], [23.4, -38], [24.6, -40], [26.4, -62]], start=22, lo=1500, fin=0.8, fout=1.4, pan=0.2)

# ---- the rain behind the glass, quiet, while its duʿāʾ stands there; then through the glass and out into it, on another plain
GLASS = [[79.9, 1], [82.5, 0]]
bed("rain1", 75.0, 84.4, [[75, -50], [76.4, -39], [80.4, -39], [82.4, -27], [84.4, -44]], start=40, lo=130, fin=1.4, fout=1.2, shut=GLASS)
bed("rain2", 80.4, 86.4, [[80.4, -46], [82.4, -27], [83.6, -29], [86.4, -54]], start=3, lo=160, hi=9000, fin=1, fout=1.6, pan=[[80.4, 0], [83, 0.1], [86.4, 0.85]])

# ---- the lands, each by its own air: heard far off, on us as its front reaches us, and then we are in it
bed("dawn-yell", 117.4, 126.4, [[117.4, -54], [119.6, -38], [124.6, -39], [126.4, -52]], start=4, lo=1500, hi=6000, fin=0.8, fout=1, pan=0.3)
bed("foreststream", 118, 126.8, [[118, -52], [120.4, -40], [125, -41], [126.8, -54]], start=60, hi=1800, fin=1, fout=1, pan=-0.55)
bed("whistle", 124.4, 131.6, [[124.4, -52], [126.7, -27], [127.8, -32], [130, -35], [131.6, -52]], start=52, hi=5200, fin=0.8, fout=1, pan=[[124.4, 0], [127, 0.45], [131, -0.2]])
bed("windtrees", 129, 136.2, [[129, -52], [131.2, -28], [132.4, -34], [134.6, -36], [136.2, -52]], start=20, lo=120, hi=3200, fin=0.8, fout=1, pan=[[129, 0], [131.5, -0.45], [136, 0.2]])
bed("dawn-bryce", 134.4, 140.8, [[134.4, -52], [136, -35], [139, -36], [140.8, -52]], start=2, lo=1100, fin=0.7, fout=1, pan=0.4)
bed("tallgrass", 134, 140.2, [[134, -52], [135.8, -33], [137.2, -37], [140.2, -52]], start=31, lo=250, hi=5600, fin=0.8, fout=1, pan=[[134, 0], [136.2, 0.5]])
bed("crickets", 138.2, 145.2, [[138.2, -52], [140.4, -35], [143, -36], [145.2, -60]], start=9, fin=0.8, fout=1.2)
bed("foreststream", 138.6, 145, [[138.6, -52], [140.4, -36], [143, -40], [145, -56]], start=101, lo=180, hi=3000, fin=0.8, fout=1, pan=-0.6)
# the snow: a hush under the song's own silence; the river; then straight up through the wind, and above it no air at all
bed("wind", 142.4, 157.2, [[142.4, -50], [144.6, -36], [150, -39], [153.6, -36], [155.6, -30], [156.4, -31], [157.2, -54]], start=40, hi=1500, fin=1, fout=0.7)
bed("foreststream", 143.4, 155.6, [[143.4, -50], [146, -34], [152, -35], [155.6, -58]], start=150, lo=200, hi=5200, fin=1.2, fout=1.2, pan=-0.6)
bed("whistle", 153.4, 157, [[153.4, -52], [155.6, -36], [156.4, -35], [157, -50]], start=56, lo=400, hi=5200, fin=0.8, fout=0.6)
# and down again into it, a year later
bed("whistle", 173.4, 179.4, [[173.4, -56], [175.4, -34], [177.4, -29], [178.4, -36], [179.4, -56]], start=54, hi=6000, fin=1, fout=0.7, pan=[[174, 0.3], [177, -0.3], [179, 0]])
bed("windtrees", 174.4, 180, [[174.4, -52], [176.6, -31], [178, -30], [180, -50]], start=1, lo=90, hi=2600, fin=1, fout=1)

# ---- a finger on the glass, small and close, each time one is seen: the plan, the fast, the night, the answer, its picture, its light, the
# card at dusk, the page, the road, the deed. The page that leaves the app is paper, and is heard to be
LOUD = db(FIELD + 5)
for t, p in ((88.53, -0.35), (106.28, -0.35), (107.83, -0.35), (109.38, -0.35), (113.7, -0.35), (115.03, 0.3), (116.73, 0.3), (117.73, 0.35), (123.43, 0.4), (127.43, 0.35), (132.93, 0.5), (181.03, -0.4), (197.03, 0.35), (199.03, 0.35), (201.03, 0.35)):
    again("drops2", 4.51, t, -25, 4.45, 0.34, rate=1.22 + 0.1 * R.random(), lo=180, hi=3400, pan=p, air=0.08, secs=0.5, fin=0.003, fout=0.2)
again("page2", 0.74, 128.05, -21, 0.18, 1.9, rate=0.9, lo=130, hi=9000, pan=[[127.6, 0.45], [128.9, -0.25]], air=0.1, fin=0.04, fout=0.35)
again("page1", 0.72, 128.95, -27, 0.03, 1.6, rate=0.86, lo=120, hi=6000, pan=-0.25, air=0.1, fin=0.04, fout=0.4)
LOUD = 1.0
# ---- what stands in the air moves the air: a breath of real wind as each one comes and as it goes, nearer for the three together
for a, b, d, l, r in ((19.3, 21.6, -31, 0.7, -0.5), (19.5, 21.8, -33, -0.8, -0.1), (23.7, 25.4, -30, -0.5, 0), (24, 25.4, -32, 0.6, 0), (105, 106.7, -38, -0.8, -0.4), (110.8, 111.8, -41, -0.3, -0.8), (113.6, 115, -40, 0.8, 0.4), (118.4, 119.4, -42, 0.4, 0.8), (119.3, 120.6, -40, 0.8, 0.5), (123.9, 124.9, -42, 0.5, 0.8), (126.1, 127.4, -40, 0.8, 0.4), (146.7, 148.6, -39, -0.7, 0.3), (151.9, 153, -40, 0.3, -0.6), (194.2, 196.6, -34, -0.3, 0.4), (202.3, 204.4, -34, -0.8, -0.4)):
    m = a + (b - a) * 0.45
    bed("windtrees", a, b, [[a, -56], [m, d], [b, -58]], start=30 + a % 9, lo=140, hi=2400, fin=0.3, fout=0.4, pan=[[a, l], [b, r]])
# ---- the two long falls have weight under them; the rain stands on both sides of us, and the birds of two mornings further apart
bed("windtrees", 116.2, 120.2, [[116.2, -50], [117.8, -30], [118.6, -29], [120.2, -52]], start=44, lo=45, hi=420, fin=0.8, fout=1.2, pan=[[116.2, -0.3], [120.2, 0.3]])
bed("windtrees", 153.8, 157.2, [[153.8, -50], [155.8, -29], [156.5, -29], [157.2, -50]], start=8, lo=45, hi=420, fin=0.8, fout=0.6)
bed("windtrees", 173.6, 179.2, [[173.6, -50], [175.4, -28], [177.2, -28], [179.2, -52]], start=60, lo=45, hi=420, fin=1, fout=1.2, pan=[[173.6, 0.3], [179.2, -0.3]])
bed("rain1", 76, 85.4, [[76, -52], [80.4, -42], [82.6, -31], [85.4, -50]], start=90, lo=200, hi=9000, fin=1.4, fout=1.4, pan=-0.8, shut=GLASS)
bed("rain2", 80.8, 86, [[80.8, -48], [82.8, -31], [86, -54]], start=30, lo=200, hi=9000, fin=1, fout=1.6, pan=0.8)
bed("dawn-bryce", 118, 125.6, [[118, -54], [120.4, -41], [124, -42], [125.6, -54]], start=6, lo=1400, hi=8000, fin=1, fout=1.2, pan=-0.7)
bed("dawn-yell", 135, 140.4, [[135, -54], [136.6, -40], [139, -41], [140.4, -54]], start=20, lo=1400, hi=8000, fin=1, fout=1.2, pan=-0.7)

# ---- the song
song = read(os.environ.get("MUSIC", os.path.join(HERE, "ramadan-track.mp3")))


def sung(rec, to, at, fin, fout):
    """the recording from rec to `to`, its second rec heard at T = at. What is left of its last note goes on in the air of a large place"""
    n = int((to - rec) * SR)
    x = song[:, int(rec * SR) :][:, :n]
    n = x.shape[1]
    t = np.arange(n) / SR
    x = x * np.sin(np.clip(t / fin, 0, 1) * np.pi / 2) * np.cos(np.clip((t - (n / SR - fout)) / fout, 0, 1) * np.pi / 2)
    plain_put(x, at, music)
    k = int(min(1.2, n / SR / 2) * SR)
    plain_put(room(x[:, -k:] * np.minimum(1, np.arange(k) / (0.5 * SR)), 2.8, 3600, 0.05) * db(-9), at + (n - k) / SR, music)


IN = 48.9
FAR = ((0, -5), (13.5, -5), (17, 0), (73.6, 0), (75.6, -8), (79.6, -8), (81.8, 0), (99, 0), (100.9, -8), (104.8, -8), (106.8, 0))
# from its first note until the call; then from the start of a line (20.65), so that it swells on Istanbul's lightning and falls quiet, and
# bursts out, as the devices rise
sung(0.3, 27.9, 0.0, 0.25, 3.6)
sung(20.65, 180.7, IN, 0.05, 0.9)
music *= db(-17) / level(music[:, int(90 * SR) : int(200 * SR)])
music *= db(np.interp(np.arange(N) / SR, *zip(*FAR)))

# a quarter less of everything round them; the search the quietest of all
LESS = db(np.interp(np.arange(N) / SR, (0, 89.6, 91.0, 100.4, 102.0), (-2.5, -2.5, -5.5, -5.5, -2.5)))
mix *= LESS
hits *= LESS
# the places step back from the singing, only in the voice's own range
voice = 20 * np.log10(slow(band(music, 400, 3600).mean(0), 0.09, 0.45) + 1e-7)
back = np.clip((voice + 34) / 12, 0, 1) * 5
mid = band(mix, 500, 4200)
mix = mix - mid * (1 - db(-back))
hits, _ = under(hits, -6.5)
out, k = under((band(mix + call, 28) + band(hits, 26) + band(music, 24)) * db(1.2), -2.2)
out[:, -int(0.8 * SR) :] *= np.linspace(1, 0, int(0.8 * SR))
with wave.open(OUT, "wb") as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(SR)
    f.writeframes((np.clip(out, -1, 1).T * 32767 + rng.uniform(-0.5, 0.5, out.T.shape)).astype("<i2").tobytes())
say = lambda x: f"{max(-99, 20 * np.log10(level(x))):5.0f}"
for a in range(0, int(END_AT), 2):
    j = slice(a * SR, (a + 2) * SR)
    print(f"{a:3d}{say(out[:, j])}{say(music[:, j])}{say((mix + call)[:, j])}{say(hits[:, j])}", end="\n" if a % 8 == 6 else "  | ")
print()
