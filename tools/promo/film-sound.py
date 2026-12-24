"""The sound of the launch film: python film-sound.py RECORDINGS_DIR OUT.wav

Real recordings only (NOTICE.md names each one), placed on the film's story clock t; the file's own clock is t + LEAD.
First next to nothing, one drop, then the takbir the app itself plays at each prayer, far away and coming nearer with the
camera. No music lies over its words. The nasheed comes in with the sun and is never cut again: one unbroken run of the
recording to the end of the film, at one level, untouched by anything else in the mix. Light is seen before thunder is
heard, and the thunder's delay is the storm's distance. MUSIC=path is the maintainer's own copy, never committed.

How it is built, so that it can be changed without guessing:
  places   the air of each land, one bed for each thing that is there. It gives way in the middle of its range, by no
           more than 5 dB, while there is singing (the voice is never turned down for the weather).
  hits     single sounds, each with the moment it must fall on. They have a ceiling of their own, so thunder never
           pulls the singing down with it.
  music    the nasheed. The adhan is with the places, in the room of its own valley.
Everything is seated where the camera sees it: the river on the left, the masjid a little right, the bolt on the left.
film-sound-check.py proves the result; run it after every change."""

import os
import subprocess
import sys
import wave

import numpy as np

SR, LEAD, END = 48000, 12.0, 80.0
N = int((LEAD + END) * SR)
DIR, OUT = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(1448)


def read(path, ch=2):
    b = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", str(ch), "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).reshape(-1, ch).astype(np.float64).T.copy()


def db(v):
    return 10 ** (v / 20)


def band(x, lo=0, hi=0):
    """a gentle filter: 12 dB an octave below lo and above hi"""
    n = x.shape[-1]
    f = np.fft.rfftfreq(n, 1 / SR)
    g = np.ones_like(f)
    if lo:
        g /= np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** 4)
    if hi:
        g /= np.sqrt(1 + (f / hi) ** 4)
    return np.fft.irfft(np.fft.rfft(x) * g, n)


def room(x, secs, dark, pre=0.02):
    """the air of a place: a decaying, darkening tail, different in each ear"""
    n = int(SR * secs)
    t = np.arange(n) / SR
    h = rng.standard_normal((2, n)) * np.exp(-6.9 * t / secs) * np.minimum(1, t / 0.03)
    h = band(h, 120, dark)
    h /= np.sqrt((h**2).sum(1, keepdims=True))
    m = x.shape[1] + n + int(pre * SR)
    k = 1 << (m - 1).bit_length()
    y = np.fft.irfft(np.fft.rfft(x, k) * np.fft.rfft(h, k), k)[:, :m]
    return np.concatenate([np.zeros((2, int(pre * SR))), y], 1)[:, :m]


def curve(points, n, at):
    """a level in dB travelling through [t, dB] points, as gain for n samples from t = at"""
    t = at + np.arange(n) / SR
    return db(np.interp(t, [p[0] for p in points], [p[1] for p in points]))


mix = np.zeros((2, N))
hits = np.zeros((2, N))
call = np.zeros((2, N))
music = np.zeros((2, N))


def put(x, at, to=None):
    bus = mix if to is None else to
    i = int(round((at + LEAD) * SR))
    a, b = max(0, i), min(N, i + x.shape[1])
    if b > a:
        bus[:, a:b] += x[:, a - i : b - i]


def level(x):
    return np.sqrt((x**2).mean()) + 1e-9


def seat(x, pan, a):
    """x put at pan, -1 left to 1 right, a number or [t, pan] points: louder and a hair earlier in the near ear, darker in the
    far one, as a head does it"""
    n = x.shape[1]
    p = np.interp(a + np.arange(n) / SR, [q[0] for q in pan], [q[1] for q in pan]) if isinstance(pan, list) else np.full(n, float(pan))
    d = int(0.0004 * SR)
    late = np.pad(x, ((0, 0), (d, 0)))[:, :n]
    dull = band(late, 0, 2600)
    out = []
    for ear, away in ((0, np.maximum(p, 0)), (1, np.maximum(-p, 0))):
        out.append((x[ear] * (1 - away) + dull[ear] * away) * db(-7 * away) * db(1.2 * np.abs(p) * (away == 0)))
    return np.array(out)


def bed(name, a, b, dbs, start=0.0, lo=0, hi=0, fin=1.0, fout=1.0, pan=None, shut=None):
    """a place heard from t = a to b; dbs is its loudness, a number or [t, dB] points. shut: [t, 0 to 1] points, how far
    it is behind glass"""
    n = int((b - a) * SR)
    x = read(os.path.join(DIR, name + ".mp3"))
    i = int(start * SR)
    if x.shape[1] - i < n and x.shape[1] > n:
        i = x.shape[1] - n
    far = i + int(4.3 * SR) if i + int(4.3 * SR) + n <= x.shape[1] else i - int(4.3 * SR)
    if np.allclose(x[0], x[1], atol=1e-4) and far >= 0:
        # one microphone: the same place a few seconds later is the other ear, with a little of both in the middle
        l, r = x[0, i : i + n], x[0, far : far + n]
        x = np.array([0.92 * l + 0.39 * r, 0.39 * l + 0.92 * r])
    else:
        x = x[:, i:]
    while x.shape[1] < n:  # too short for its scene: laid end over end, joined slowly
        f = min(int(0.8 * SR), x.shape[1] // 3)
        r = np.sin(np.linspace(0, np.pi / 2, f))
        x = np.concatenate([x[:, :-f], x[:, -f:] * r[::-1] + x[:, :f] * r, x[:, f:]], 1)
    x = band(x[:, :n], lo, hi)
    x /= level(x)
    if shut:
        g = np.interp(a + np.arange(n) / SR, [q[0] for q in shut], [q[1] for q in shut])
        x = x * (1 - g) + band(x, 0, 620) * g
    if pan is not None:
        x = seat(x, pan, a)
    e = np.minimum(1, np.arange(n) / (fin * SR)) * np.minimum(1, (n - np.arange(n)) / (fout * SR))
    e = np.sin(e * np.pi / 2)
    put(x * e * (curve(dbs, n, a) if isinstance(dbs, list) else db(dbs)), a)


def one(name, hit, at, top, start, dur, lo=0, hi=0, pan=0.0, air=0.0, secs=1.5, dark=3000, fin=0.01, fout=0.3):
    """a single sound: the moment `hit` of the recording falls exactly on t = at, its peak at `top` dB"""
    x = read(os.path.join(DIR, name + ".mp3"))[:, int(start * SR) : int((start + dur) * SR)]
    n = x.shape[1]
    e = np.minimum(1, np.arange(n) / (fin * SR)) * np.minimum(1, (n - np.arange(n)) / (fout * SR))
    x = band(x * e, lo, hi)
    x *= db(top) / (abs(x).max() + 1e-9)
    a = at - (hit - start)
    put(seat(x, pan, a), a, hits)
    if air:
        put(room(x, secs, dark) * air, a, hits)


# ---- the last of the night, Jakarta: almost nothing, one drop, and the call from across the river
bed("crickets", -12, 11.5, [[-12, -62], [-9, -58], [-7, -50], [2, -46], [9, -47], [11.5, -60]], start=5, fin=2.5, fout=2.5)
bed("foreststream", -7.4, 12.6, [[-7.4, -66], [-3, -46], [4, -42], [9, -45], [12.6, -56]], start=20, lo=150, fin=2, fout=1.5, pan=[[-7.4, 0], [2, -0.15], [8, -0.55]])
one("drops2", 4.51, -7.75, -9, 4.40, 0.9, lo=160, air=0.5, secs=3.4, dark=5200, fin=0.005, fout=0.4)

adhan = read(os.path.join(HERE, "../../android/res/raw/adhan_takbir.ogg"))
adhan /= abs(adhan).max()
A0 = -7.4
m = adhan.shape[1]
near = np.interp(A0 + np.arange(m) / SR, [-7.4, -3, 4, 9, 14], [0.0, 0.12, 0.7, 1.0, 0.9])
come = curve([[-7.4, -15], [-3, -10.5], [2, -6], [7, -3], [14, -3]], m, A0)
far = band(adhan, 260, 1500)
AT = [[-7.4, 0.14], [2, 0.08], [9, 0.16]]  # where its minaret stands on the screen
put(seat(far * (1 - near) * come * db(-15), AT, A0), A0, call)
put(seat(band(adhan, 90, 7500) * near * come * db(-7), AT, A0), A0, call)
put(room(adhan * (1 - near * 0.55) * come, 4.2, 2300, 0.09) * db(-14.5), A0, call)

# ---- the nasheed: in on the sunrise, and then exactly as it was sung, without a cut, until the picture goes
song = read(os.environ.get("MUSIC", os.path.join(HERE, "ramadan-track.mp3")))
OFF, IN, GO, GONE = 26.9, 11.5, 77.3, 79.15
n = int((GONE - IN) * SR)
x = song[:, int(round((IN + OFF) * SR)) :][:, :n]
t = IN + np.arange(n) / SR
x = x * np.sin(np.clip((t - IN) / 1.5, 0, 1) * np.pi / 2) * np.cos(np.clip((t - GO) / (GONE - GO), 0, 1) * np.pi / 2)
put(x, IN, music)
# its last phrase is left hanging in the air of a large place, so that it ends and is not switched off
k = int((GO - 0.4 - IN) * SR)
put(room(x[:, k:] * np.minimum(1, np.arange(n - k) / (0.8 * SR)), 2.6, 3600, 0.05) * db(-9), GO - 0.4, music)
music *= db(-17) / level(music[:, int(28 * SR) : int(70 * SR)])

# ---- Samarkand: birds at sunrise, a gust through the leaves, driven snow, the thaw, blossom, one apricot
one("wings", 0.6, 13.35, -21, 0.0, 2.7, lo=220, pan=[[12.7, -0.25], [15.4, -0.8]], air=0.12, fin=0.25, fout=1.2)  # the flock on the left
bed("dawn-bryce", 12.6, 17.0, -33, lo=900, fin=0.8, fout=0.9)
bed("windtrees", 15.6, 18.9, [[15.6, -44], [16.8, -31], [17.5, -26], [18.9, -36]], start=0.0, lo=120, hi=6500, fin=0.7, fout=0.8, pan=[[15.6, 0.5], [17.4, 0], [18.9, -0.4]])
bed("whistle", 17.1, 20.2, [[17.1, -46], [18.2, -28], [18.9, -25.5], [19.5, -32], [20.2, -50]], start=54.5, hi=7000, fin=0.8, fout=0.7)
bed("dawn-yell", 19.3, 24.4, [[19.3, -44], [20.4, -31], [23, -31], [24.4, -44]], start=32.0, lo=1200, fin=0.8, fout=0.9)
one("robin", 1.21, 20.75, -19, 0.0, 2.3, lo=1000, pan=-0.45, air=0.25)
one("thrush", 1.42, 22.95, -23, 1.0, 1.7, lo=900, pan=0.5, air=0.4)
one("grass1", 0.89, 22.2, -8, 0.5, 0.78, hi=5200, pan=-0.12, fin=0.02, fout=0.2)
bed("tallgrass", 21.9, 24.2, -38, start=8, lo=300, fin=0.4, fout=0.9)

# ---- Istanbul: the wind first, light, then its thunder; the rain arrives as we come down into it
bed("wind", 23.9, 40.4, [[23.9, -48], [26, -33], [31, -29], [35.5, -31], [38.5, -38], [40.4, -52]], start=6, hi=2600, fin=1, fout=1.6)
BEHIND = [[36.0, 0], [37.7, 1]]  # the storm goes behind the glass of the phone as we draw back from it
bed("rain1", 27.4, 40.6, [[27.4, -52], [30.2, -36], [31.8, -30], [35.6, -30.5], [37.8, -30], [39.6, -40], [40.6, -56]], start=22, lo=130, fin=1.2, fout=1.4, shut=BEHIND)
bed("rain2", 30.6, 38.6, [[30.6, -50], [32.0, -34], [35.8, -34.5], [38.6, -48]], start=6.5, lo=300, fin=1.2, fout=1.4, shut=BEHIND)
one("thunder11", 14.36, 29.75, -13, 13.2, 5.5, hi=900, pan=0.35, fin=0.9, fout=3)  # the flash at 27.40, eight hundred metres off
one("thunder6", 1.38, 32.12, -6, 0.5, 6.5, pan=-0.35, air=0.12, secs=2.6, dark=1500, fin=0.35, fout=2.6)  # the strikes at 31.42 and 31.84
one("thunder1", 3.53, 38.75, -9, 2.2, 7.0, hi=2600, pan=0.15, fin=0.5, fout=4)  # the one on the phone, 37.92

# ---- dusk in Cairo: a wide river, the last birds
bed("dawn-yell", 50.4, 55.6, -40, start=6, lo=1500, hi=6000, fin=0.8, fout=0.5, pan=0.3)
bed("foreststream", 51.0, 55.6, [[51, -50], [53, -41], [55.6, -42]], start=60, hi=1800, fin=1, fout=0.4, pan=-0.55)

# ---- the lands. Each comes down the valley as its own air: heard far off, on us as it passes, and then we are in it.
#      The highest point of each is the moment its front reaches the camera (ROUTE in world/journey.js)
bed("whistle", 54.8, 56.7, [[54.8, -48], [55.5, -25], [55.8, -31], [56.7, -44]], start=55.6, hi=5200, fin=0.3, fout=0.5, pan=[[54.8, 0], [55.6, 0.45]])
bed("windtrees", 55.9, 57.6, [[55.9, -46], [56.58, -26], [56.85, -33], [57.6, -44]], start=22, lo=160, hi=6500, fin=0.3, fout=0.4, pan=[[55.9, 0], [56.7, -0.45]])
bed("dawn-bryce", 56.4, 57.7, -36, start=2, lo=1100, fin=0.3, fout=0.5, pan=0.4)
bed("tallgrass", 56.9, 58.25, [[56.9, -46], [57.5, -27], [57.75, -34], [58.25, -46]], start=31, lo=250, hi=5600, fin=0.3, fout=0.4, pan=[[56.9, 0], [57.6, 0.5]])
bed("dawn-yell", 57.7, 59.1, [[57.7, -46], [58.15, -31], [59.1, -40]], start=40, lo=1200, fin=0.3, fout=0.5, pan=0.35)
bed("foreststream", 57.6, 59.2, [[57.6, -48], [58.2, -33], [59.2, -42]], start=101, lo=180, hi=3000, fin=0.3, fout=0.5, pan=-0.6)
bed("crickets", 58.3, 60.9, [[58.3, -48], [58.9, -33], [60.0, -35], [60.9, -50]], start=9, fin=0.3, fout=0.7)

# ---- Trondheim: the river on the left, the cold air, then straight up through the wind, and above it no air at all
bed("wind", 59.6, 69.3, [[59.6, -46], [60.6, -30], [62.6, -37], [66, -35], [67.6, -30], [68.5, -29], [69.3, -50]], start=40, hi=1500, fin=0.6, fout=0.7)
bed("whistle", 65.8, 69.2, [[65.8, -50], [67.8, -36], [68.6, -34], [69.2, -48]], start=56, lo=400, hi=5200, fin=0.8, fout=0.6)
bed("foreststream", 60.2, 68.4, [[60.2, -50], [62.4, -32], [65.8, -33], [68.4, -56]], start=150, lo=200, hi=5200, fin=1.2, fout=1.2, pan=-0.6)


def under(x, top):
    """a ceiling held softly, never a hard edge: x with no peak above top dB, and the gain that did it"""
    c, q, w = db(top), 8, 48  # looked at in blocks of 8 samples, 8 ms each way
    p = np.max(abs(x), 0)
    p = np.pad(p, (0, -len(p) % q)).reshape(-1, q).max(1)
    k = np.minimum(1, c / np.maximum(p, c))
    k = np.lib.stride_tricks.sliding_window_view(np.pad(k, (w, w), mode="edge"), 2 * w + 1).min(1)
    b = np.hanning(2 * w + 1)
    k = np.convolve(np.pad(k, (w, w), mode="edge"), b / b.sum(), "valid")
    k = np.interp(np.arange(x.shape[1]), np.arange(len(k)) * q + q / 2, k)
    return x * k, k


def slow(x, up, down):
    """an envelope in steps of 5 ms that rises in `up` seconds and falls in `down`"""
    h = int(0.005 * SR)
    m = len(x) // h
    v = np.sqrt((x[: m * h].reshape(m, h) ** 2).mean(1))
    a, b, y, o = 1 - np.exp(-0.005 / up), 1 - np.exp(-0.005 / down), 0.0, np.empty(m)
    for i, q in enumerate(v):
        y += (q - y) * (a if q > y else b)
        o[i] = y
    return np.interp(np.arange(len(x)), np.arange(m) * h + h / 2, o)


# the places step back from the singing, only in the voice's own range
voice = 20 * np.log10(slow(band(music, 400, 3600).mean(0), 0.09, 0.45) + 1e-7)
back = np.clip((voice + 34) / 12, 0, 1) * 5
mid = band(mix, 500, 4200)
mix = mix - mid * (1 - db(-back))
hits, _ = under(hits, -6.5)

rest = band(mix + call, 28) + band(hits, 26)
gain = db(1.2)
out, k = under((rest + band(music, 24)) * gain, -1.3)
out[:, -int(0.8 * SR) :] *= np.linspace(1, 0, int(0.8 * SR))
out = np.clip(out, -1, 1)
if os.environ.get("STEMS"):  # each part alone, for film-sound-check.py
    np.savez(os.environ["STEMS"], rest=((mix + call + hits) * gain).astype("f4"), music=(music * gain).astype("f4"), call=(call * gain).astype("f4"), held=k[::48].astype("f4"))
with wave.open(OUT, "wb") as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(SR)
    f.writeframes((out.T * 32767 + rng.uniform(-0.5, 0.5, out.T.shape)).astype("<i2").tobytes())
for a in range(-12, 80, 4):
    i = int((a + LEAD) * SR)
    j = slice(i, i + 4 * SR)
    print(f"{a:4d}  all {20 * np.log10(level(out[:, j])):6.1f}  peak {20 * np.log10(abs(out[:, j]).max() + 1e-9):6.1f}  places {20 * np.log10(level((mix + call)[:, j])):6.1f}  hits {20 * np.log10(level(hits[:, j])):6.1f}  song {20 * np.log10(level(music[:, j])):6.1f}  held {20 * np.log10(k[j].min()):5.1f}")
