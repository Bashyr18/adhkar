"""The sound of the whole film: python sound-whole.py RECORDINGS_DIR OUT.wav     (MUSIC=path: the maintainer's own copy, never committed)
One soundtrack from the first frame to the last. The plain keeps the sounds sound.py gave it, the journey keeps those of film-sound.py,
each moved to where it now stands. The song is one recording, one
unbroken run from its first note: in as the sun comes over Samarkand, once the words of the adhān are over, and on without a stop to its own
pause (156.4), which falls on the name.
While the rain's duʿāʾ and the verse stand to be read it goes on far off, under them, and comes near again."""
import json, os, re, sys, wave

HERE = os.path.dirname(os.path.abspath(__file__))
old = open(os.path.join(HERE, "../film-sound.py"), encoding="utf8").read()
new = open(os.path.join(HERE, "sound.py"), encoding="utf8").read()
CLOCK = json.load(open(os.path.join(HERE, "../../../build/field/clock.json")))
END_AT = 206.2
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
FAR = ((0, 0), (73.6, 0), (75.6, -8), (79.6, -8), (81.8, 0), (99, 0), (100.9, -8), (104.8, -8), (106.8, 0))
sung(0.3, 157.4, IN, 0.05, 0.9)
music *= db(-17) / level(music[:, int(90 * SR) : int(200 * SR)])
music *= db(np.interp(np.arange(N) / SR, *zip(*FAR)))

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
