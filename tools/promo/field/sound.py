"""The sound of The Field: python sound.py RECORDINGS_DIR OUT.wav     Real recordings only (NOTICE.md names each).
On the film's own clock. Every part of the app has a sound of its own, taken from what the land does when it is touched, so that with
the picture off one could still tell which is on. The tools are film-sound.py's own; clock.json (clock.js) says when each of the 33 is counted."""
import json, os, sys, wave

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, "../film-sound.py"), encoding="utf8").read()
CLOCK = json.load(open(os.path.join(HERE, "../../../build/field/clock.json")))
D, S, U, LAST = 0.0, CLOCK["ask"], CLOCK["off"], 92.0
head = src.split("# ---- the last of the night")[0].replace("48000, 12.0, 80.0", f"48000, 0.0, {LAST}").replace("__file__", repr(os.path.join(HERE, "../film-sound.py")))
exec(compile(head, "film-sound.py", "exec"))
exec(src[src.index("def under(") : src.index("def slow(")])


def again(name, hit, at, top, start, dur, rate=1.0, lo=0, hi=0, pan=0.0, air=0.0, secs=1.2, dark=2600, fin=0.01, fout=0.2):
    """the same as one(), but larger or smaller than it was, so that no two are alike"""
    x = read(os.path.join(DIR, name + ".mp3"))[:, int(start * SR) : int((start + dur) * SR)]
    n = int(x.shape[1] / rate)
    q = np.arange(n) * rate
    x = np.array([np.interp(q, np.arange(x.shape[1]), c) for c in x])
    e = np.minimum(1, np.arange(n) / (fin * SR)) * np.minimum(1, (n - np.arange(n)) / (fout * SR))
    x = band(x * e, lo, hi)
    x *= db(top) / (abs(x).max() + 1e-9)
    a = at - (hit - start) / rate
    put(seat(x, pan, a), a, hits)
    if air:
        put(room(x, secs, dark) * air, a, hits)


R = np.random.default_rng(33)

# ---- the fall. A room at night: hardly anything. A finger; and the squares come up like a crop
bed("wind", D, D + 4.2, [[0, -66], [1, -56], [3, -52], [4.2, -60]], start=30, hi=260, fin=0.8, fout=1)
one("drops2", 4.51, D + 1.6, -19, 4.45, 0.5, lo=120, hi=1500, fin=0.004, fout=0.3)
bed("tallgrass", D + 1.8, D + 4.6, [[1.8, -56], [2.6, -38], [3.4, -35], [4.6, -50]], start=31, lo=400, hi=7000, fin=0.4, fout=0.8)
# down: the wind is under us, then round us, then gone as we level out
bed("whistle", D + 2.9, D + 7.5, [[2.9, -58], [4.2, -38], [5.6, -26], [6.5, -23], [7.0, -33], [7.5, -60]], start=54.0, hi=6500, fin=0.8, fout=0.4, pan=[[3, 0.3], [5, -0.3], [6.6, 0]])
bed("windtrees", D + 3.4, D + 7.4, [[3.4, -54], [5.2, -33], [6.5, -27], [7.0, -38], [7.4, -60]], start=1.0, lo=90, hi=2600, fin=0.8, fout=0.4)
# and we are over water at first light
bed("foreststream", D + 7.1, 15.6, [[7.1, -58], [8.0, -39], [9.6, -34], [14.2, -36], [15.6, -48]], start=62, lo=180, hi=5200, fin=0.5, fout=0.5, pan=0.08)
bed("dawn-yell", D + 7.7, 15.6, [[7.7, -52], [9, -37], [14.2, -36], [15.6, -50]], start=32, lo=1300, fin=0.8, fout=0.5, pan=-0.3)
bed("tallgrass", D + 7.9, 15.6, [[7.9, -56], [9.5, -41], [14.2, -39], [15.6, -46]], start=8, lo=300, fin=0.8, fout=0.5)
one("robin", 1.21, D + 9.7, -21, 0.0, 2.3, lo=1000, pan=0.5, air=0.3)

# ---- the count: one wing to each, then all of them together, going over to the right
for i, c in enumerate(CLOCK["counts"]):
    s = 1 if i % 2 else -1
    again("wings", 0.95, c + 0.05, -19 + 3.0 * R.random() - 0.10 * i, 0.55, 0.95, rate=0.86 + 0.34 * R.random(), lo=260, hi=7500, pan=s * (0.15 + 0.5 * R.random()), air=0.10, fin=0.03, fout=0.45)
# then a flock goes up at once, over our heads and away to the right, a few wings of it close by
again("flock", 5.85, 14.55, -11, 5.2, 5.6, rate=0.9, lo=150, hi=8000, pan=[[14.0, -0.35], [16.0, 0.25], [18.4, 0.8]], air=0.16, fin=0.12, fout=2.6)
for i in range(14):
    k = (i + R.random()) / 14
    again("wings", 0.95, 14.3 + 1.8 * k**1.25, -22 - 8 * k, 0.4, 1.5, rate=0.8 + 0.4 * R.random(), lo=240, hi=6500, pan=float(np.clip(-0.5 + 1.2 * k + 0.4 * (R.random() - 0.5), -0.95, 0.95)), air=0.14, fin=0.08, fout=0.8)

# ---- the day in seven seconds: morning birds, the wind of noon, the insects of the afternoon, one passing into the next
bed("dawn-bryce", 14.4, 18.2, [[14.4, -52], [15.6, -34], [16.6, -35], [18.2, -56]], start=1, lo=1000, fin=0.6, fout=1.0, pan=[[14.4, -0.5], [18.2, 0.1]])
bed("whistle", 15.0, 21.6, [[15, -56], [16.6, -33], [18.2, -27], [19.6, -32], [21.6, -50]], start=54.0, hi=5200, fin=0.9, fout=1.0, pan=[[15, -0.7], [18.4, 0], [21.6, 0.7]])
bed("windtrees", 15.4, 25.0, [[15.4, -50], [18.4, -35], [21, -37], [23.4, -31], [25, -44]], start=20, lo=110, hi=5200, fin=1, fout=1)
bed("tallgrass", 16.8, 22.6, [[16.8, -54], [19, -38], [21, -37], [22.6, -52]], start=4, lo=350, fin=0.8, fout=0.8, pan=[[16.8, -0.3], [22.6, 0.4]])
bed("crickets", 18.8, 23.0, [[18.8, -60], [20.6, -40], [21.6, -41], [23, -60]], start=9, lo=1800, fin=0.8, fout=0.8, pan=0.35)

# ---- rain: heard before it comes, from the left; over us; away to the right
one("thunder6", 1.6, 23.7, -21, 0.4, 8.0, hi=420, pan=-0.45, air=0.25, secs=3.6, dark=700, fin=0.5, fout=3.5)
bed("rain1", 23.2, 28.4, [[23.2, -58], [25, -42], [26.2, -31], [27.4, -30], [28.4, -40]], start=4, lo=180, hi=8000, fin=1, fout=0.8, pan=[[23.2, -0.85], [26, -0.35], [28.4, 0.1]])
bed("rain2", 25.0, 31.4, [[25, -54], [26.4, -33], [28.4, -29], [29.6, -33], [31.4, -56]], start=3, lo=160, hi=9000, fin=0.8, fout=1.2, pan=[[25, -0.4], [28, 0.1], [31.4, 0.85]])
for t, r, p in ((30.3, 1.0, -0.3), (30.95, 1.12, 0.25), (31.8, 0.92, -0.1)):
    again("drops2", 4.51, t, -24, 4.45, 0.5, rate=r, lo=160, hi=4200, pan=p, air=0.2, fin=0.004, fout=0.3)

# ---- a page, a page, a page: the wheat a little fuller after each, and the evening coming
bed("tallgrass", 30.4, 37.6, [[30.4, -52], [31.6, -40], [32.5, -40], [33, -36], [34.6, -36], [35.2, -31], [36.2, -32], [37.6, -50]], start=52, lo=240, fin=0.8, fout=1.1)
bed("dawn-yell", 31.4, 36.6, [[31.4, -56], [32.8, -39], [35, -40], [36.6, -56]], start=12, lo=1500, fin=0.8, fout=1.0, pan=0.3)
for t, p, name, hit, a, d in ((30.95, -0.2, "page1", 0.72, 0.03, 1.6), (32.75, 0.35, "page2", 0.74, 0.18, 1.9), (34.85, 0.35, "page2", 8.28, 8.0, 1.3)):
    again(name, hit, t + 0.05, -17, a, d, rate=0.94, lo=140, hi=9000, pan=[[t - 0.4, p + 0.25], [t + 0.5, p - 0.35]], air=0.07, fin=0.04, fout=0.35)
one("robin", 1.21, 34.0, -25, 0.0, 2.3, lo=1000, pan=-0.5, air=0.4)

# ---- the search. Night insects by the thousand; at each letter a breath, and there are fewer. Then nothing at all
TYPED = [(1.5, 6236 - 1925), (2.05, 1346), (2.55, 284), (3.0, 116), (3.4, 42), (3.95, 38), (4.25, 80), (4.52, 14), (4.78, 1), (5.35, 2), (5.85, 1)]
steps, now = [[S - 1.6, -62], [S + 0.8, -34]], -34.0
for i, (t, gone) in enumerate(TYPED):
    steps.append([S + t, now])
    now -= 2.9
    steps.append([S + t + 0.22, now])
    loud = -13 - 1.5 * i + (i % 3) * 0.7
    k = 14.2 + (i * 5.3) % 60
    one("windtrees", k + 0.05, S + t + 0.05, loud - 5, k, 0.62, lo=420, hi=3600, pan=(-0.5, 0.35, 0.1, -0.25, 0.5)[i % 5], fin=0.03, fout=0.5, air=0.18, secs=1.1, dark=2600)
steps += [[S + 6.5, -90], [S + 7, -90]]
bed("crickets", S - 1.6, S + 6.4, steps, start=5, fin=0.6, fout=0.5)
# when we have reached it: the smallest air there is, so that the ear knows it is not deaf. Nothing else while the verse stands there
bed("wind", S + 8.6, 53.0, [[S + 8.6, -76], [S + 10, -54], [51, -53], [53, -60]], start=52, hi=420, fin=1, fout=1)

# ---- lanterns, and people walking to the masjid: many feet on an earth path, each step another one of the recording's, no voices
STEPS = [0.39, 1.03, 1.58, 2.16, 3.18, 3.8, 4.49, 5.22, 6.01, 6.62, 7.32, 8.0, 8.67, 9.5, 10.77, 11.59, 12.85, 13.5, 14.3, 16.95, 18.31, 19.09, 22.52]
for i in range(84):
    t = 51.7 + 6.0 * i / 84 + 0.10 * R.random()
    near = min(1, max(0, (t - 51.4) / 1.2)) * min(1, max(0, (58.2 - t) / 1.6))
    k = STEPS[(i * 7) % len(STEPS)]
    again("feet", k, t, -35 + 9 * near + 4 * R.random(), k - 0.12, 0.46, rate=0.72 + 0.28 * R.random(), lo=90, hi=2400, pan=0.15 + 0.6 * (R.random() - 0.35), air=0.22, secs=0.9, dark=1500, fin=0.03, fout=0.2)
bed("crickets", 51.4, 62.8, [[51.4, -62], [53, -43], [58, -43], [61, -47], [62.8, -64]], start=1, fin=1, fout=1.2, pan=-0.35)
bed("foreststream", 51.8, 64.6, [[51.8, -60], [53.4, -43], [57.4, -38], [59.6, -36], [62.2, -35], [64.6, -52]], start=140, lo=170, hi=6000, fin=1, fout=1, pan=[[51.8, 0], [59, -0.2], [62.6, -0.1]])
# the answer; and the day of rest, when the water goes round
again("drops2", 4.51, 59.25, -23, 4.45, 0.5, rate=1.06, lo=160, hi=3800, pan=-0.35, air=0.3, fin=0.004, fout=0.3)
bed("dawn-yell", 61.2, 65.6, [[61.2, -58], [62.8, -38], [64.2, -36], [65.6, -52]], start=36, lo=1200, fin=0.8, fout=1.0, pan=0.25)

# ---- the road: air past both ears; then the land turns about us, and stops
bed("whistle", 63.6, 71.4, [[63.6, -58], [64.7, -29], [65.8, -24], [66.8, -27], [68.4, -26], [70, -33], [71, -58]], start=70, lo=90, hi=6800, fin=0.7, fout=0.5, pan=[[63.6, 0], [66.6, 0.1], [67.6, -0.8], [68.8, 0.75], [70, -0.3], [71, 0]])
bed("windtrees", 63.8, 70.8, [[63.8, -52], [65, -32], [66.4, -30], [68.4, -33], [70.8, -58]], start=60, lo=70, hi=1500, fin=0.6, fout=0.8, pan=[[63.8, -0.4], [66.6, 0.4], [68.6, -0.5], [70.8, 0]])
# under the wind, the road itself: tyres, and nothing of an engine
bed("road", 63.8, 68.4, [[63.8, -56], [64.8, -34], [65.7, -28], [66.6, -31], [67.4, -42], [68.4, -62]], start=14.3, lo=70, hi=1900, fin=0.6, fout=0.7, pan=[[63.8, 0.1], [66.4, -0.1], [68.4, 0.3]])
for t, p in ((64.75, -0.8), (65.2, 0.75), (65.72, -0.8), (66.15, 0.7), (66.5, -0.75)):
    one("windtrees", 31.3, t, -21, 31.0, 0.6, lo=300, hi=5200, pan=[[t - 0.25, p * 0.2], [t + 0.05, p]], fin=0.22, fout=0.3)
again("drops2", 4.51, 71.0, -25, 4.45, 0.5, rate=0.9, lo=160, hi=3000, pan=-0.35, air=0.3, fin=0.004, fout=0.3)

# ---- one ear of wheat, dry, close by
bed("tallgrass", 70.6, U + 0.6, [[70.6, -58], [71.8, -41], [73.4, -39], [U + 0.6, -36]], start=24, lo=700, fin=0.7, fout=0.6, pan=0.3)
one("robin", 1.21, 72.6, -28, 0.0, 2.3, lo=1000, pan=-0.6, air=0.5)

# ---- the rise. Dry wheat at the ear, morning, then all of it going down away from us and shut behind glass
SHUT = [[U + 6.2, 0], [U + 8.4, 1]]
bed("tallgrass", U, U + 5.6, [[U, -44], [U + 0.8, -30], [U + 2, -32], [U + 4, -44], [U + 5.6, -58]], start=40, lo=260, fin=0.6, fout=1)
bed("dawn-bryce", U, U + 9, [[U, -46], [U + 1, -36], [U + 3, -40], [U + 9, -52]], start=1, lo=900, fin=0.6, fout=1, shut=SHUT, pan=0.3)
bed("windtrees", U + 1.6, U + 9.6, [[U + 1.6, -52], [U + 3.6, -31], [U + 5, -27], [U + 7, -33], [U + 9.6, -58]], start=40, lo=80, hi=3800, fin=0.8, fout=1.2, shut=SHUT)
bed("wind", U + 5.0, LAST, [[U + 5, -58], [U + 7.4, -50], [U + 11, -54], [LAST, -58]], start=30, hi=260, fin=1, fout=0.8)
one("thrush", 1.42, U + 10.6, -25, 1.0, 1.7, lo=900, hi=2600, pan=0.6, air=0.9, secs=0.7, dark=1800)
one("robin", 1.21, 89.4, -31, 0.0, 2.3, lo=900, hi=2600, pan=0.6, air=0.9, secs=0.7, dark=1800)

hits, _ = under(hits, -6.5)
out, k = under((band(mix, 28) + band(hits, 26)) * db(9), -2.2)
out[:, -int(1.2 * SR) :] *= np.linspace(1, 0, int(1.2 * SR))
with wave.open(OUT, "wb") as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(SR)
    f.writeframes((np.clip(out, -1, 1).T * 32767 + rng.uniform(-0.5, 0.5, out.T.shape)).astype("<i2").tobytes())
for a in range(0, int(LAST)):
    j = slice(a * SR, (a + 1) * SR)
    print(f"{a:3d} {20 * np.log10(level(out[:, j])):6.1f} peak {20 * np.log10(abs(out[:, j]).max() + 1e-9):6.1f}", end="\n" if a % 4 == 3 else "  |  ")
print()
