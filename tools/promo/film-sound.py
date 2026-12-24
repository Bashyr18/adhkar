"""The sound of the launch film: python film-sound.py RECORDINGS_DIR OUT.wav

Real recordings only (NOTICE.md names each one), placed on the film's story clock t; the file's own clock is t + LEAD.
First next to nothing, one drop, then the takbir the app itself plays at each prayer, far away and coming nearer with the
camera. No music lies over its words. The nasheed comes in with the sun. Light is seen before thunder is heard, and the
thunder's delay is the storm's distance. MUSIC=path is the maintainer's own copy of the track, never committed."""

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
music = np.zeros((2, N))


def put(x, at, to=None):
    bus = mix if to is None else to
    i = int(round((at + LEAD) * SR))
    a, b = max(0, i), min(N, i + x.shape[1])
    if b > a:
        bus[:, a:b] += x[:, a - i : b - i]


def level(x):
    return np.sqrt((x**2).mean()) + 1e-9


def bed(name, a, b, dbs, start=0.0, lo=0, hi=0, fin=1.0, fout=1.0, wide=True):
    """a place heard from t = a to b; dbs is its loudness, a number or [t, dB] points"""
    n = int((b - a) * SR)
    x = read(os.path.join(DIR, name + ".mp3"))
    i = int(start * SR)
    x = x[:, i:]
    while x.shape[1] < n:  # too short for its scene: laid end over end, joined slowly
        f = min(int(0.8 * SR), x.shape[1] // 3)
        r = np.sin(np.linspace(0, np.pi / 2, f))
        x = np.concatenate([x[:, :-f], x[:, -f:] * r[::-1] + x[:, :f] * r, x[:, f:]], 1)
    x = band(x[:, :n], lo, hi)
    x /= level(x)
    if wide and np.allclose(x[0], x[1], atol=1e-4):
        x[1] = np.roll(x[1], int(0.017 * SR))
    e = np.minimum(1, np.arange(n) / (fin * SR)) * np.minimum(1, (n - np.arange(n)) / (fout * SR))
    e = np.sin(e * np.pi / 2)
    put(x * e * (curve(dbs, n, a) if isinstance(dbs, list) else db(dbs)), a)


def one(name, hit, at, top, start, dur, lo=0, hi=0, pan=0.0, air=0.0, secs=1.5, dark=3000, fin=0.01, fout=0.3):
    """a single sound: the moment `hit` of the recording falls exactly on t = at, its peak at `top` dB"""
    x = read(os.path.join(DIR, name + ".mp3"))[:, int(start * SR) : int((start + dur) * SR)]
    n = x.shape[1]
    e = np.minimum(1, np.arange(n) / (fin * SR)) * np.minimum(1, (n - np.arange(n)) / (fout * SR))
    x = band(x * e, lo, hi)
    x /= abs(x).max() + 1e-9
    x *= db(top) * np.array([[min(1, 1 - pan)], [min(1, 1 + pan)]])
    put(x, at - (hit - start))
    if air:
        put(room(x, secs, dark) * air, at - (hit - start))


# ---- the last of the night, Jakarta: almost nothing, one drop, and the call from across the river
bed("crickets", -12, 11.5, [[-12, -62], [-9, -58], [-7, -50], [2, -46], [9, -47], [11.5, -60]], start=5, fin=2.5, fout=2.5)
bed("foreststream", -7.4, 12.6, [[-7.4, -66], [-3, -46], [4, -42], [9, -45], [12.6, -56]], start=20, lo=150, fin=2, fout=1.5)
one("drops2", 4.51, -7.75, -9, 4.40, 0.9, lo=160, air=0.5, secs=3.4, dark=5200, fin=0.005, fout=0.4)

adhan = read(os.path.join(HERE, "../../android/res/raw/adhan_takbir.ogg"))
adhan /= abs(adhan).max()
A0 = -7.4
m = adhan.shape[1]
near = np.interp(A0 + np.arange(m) / SR, [-7.4, -3, 4, 9, 14], [0.0, 0.12, 0.7, 1.0, 0.9])
come = curve([[-7.4, -15], [-3, -10.5], [2, -6], [7, -3], [14, -3]], m, A0)
far = band(adhan, 260, 1500)
put(far * (1 - near) * come * db(-15), A0)
put(band(adhan, 90, 7500) * near * come * db(-7), A0)
put(room(adhan * (1 - near * 0.55) * come, 4.2, 2300, 0.09) * db(-14.5), A0)

# ---- the nasheed: in on the sunrise, out for the northern night, its last phrase as the earth falls away
song = read(os.environ.get("MUSIC", os.path.join(HERE, "ramadan-track.mp3")))
OFF = 26.9


def sing(a, b, src, fin, fout, g):
    x = song[:, int(src * SR) : int((src + b - a) * SR)].copy()
    n = x.shape[1]
    e = np.minimum(1, np.arange(n) / (fin * SR)) * np.minimum(1, (n - np.arange(n)) / (fout * SR))
    put(x * np.sin(np.clip(e, 0, 1) * np.pi / 2) * db(g), a, music)


sing(11.5, 62.75, 11.5 + OFF, 1.5, 1.1, 0)
sing(68.9, 79.6, 207.05 - 0.1, 0.25, 2.4, 0)
music *= db(-17) / level(music[:, int(28 * SR) : int(70 * SR)])

# ---- Samarkand: birds at sunrise, a gust through the leaves, driven snow, the thaw, blossom, one apricot
bed("dawn-bryce", 12.6, 17.0, -33, lo=900, fin=0.8, fout=0.9)
bed("windtrees", 15.6, 18.9, [[15.6, -44], [16.8, -31], [17.5, -26], [18.9, -36]], start=0.0, lo=120, hi=6500, fin=0.7, fout=0.8)
bed("whistle", 17.1, 20.2, [[17.1, -46], [18.2, -28], [18.9, -25.5], [19.5, -32], [20.2, -50]], start=54.5, hi=7000, fin=0.8, fout=0.7)
bed("dawn-yell", 19.3, 24.4, [[19.3, -44], [20.4, -31], [23, -31], [24.4, -44]], start=32.0, lo=1200, fin=0.8, fout=0.9)
one("robin", 1.21, 20.75, -19, 0.0, 2.3, lo=1000, pan=-0.45, air=0.25)
one("thrush", 1.42, 22.95, -23, 1.0, 1.7, lo=900, pan=0.5, air=0.4)
one("grass1", 0.89, 22.2, -8, 0.5, 0.78, hi=5200, fin=0.02, fout=0.2)
bed("tallgrass", 21.9, 24.2, -38, start=8, lo=300, fin=0.4, fout=0.9)

# ---- Istanbul: the wind first, light, then its thunder; the rain arrives as we come down into it
bed("wind", 23.9, 40.4, [[23.9, -48], [26, -33], [31, -29], [35.5, -31], [38.5, -38], [40.4, -52]], start=6, hi=2600, fin=1, fout=1.6)
bed("rain1", 27.4, 40.6, [[27.4, -52], [30.2, -36], [31.8, -28], [35.6, -27.5], [37.8, -31], [39.6, -41], [40.6, -56]], start=22, lo=130, fin=1.2, fout=1.4)
bed("rain2", 30.6, 38.6, [[30.6, -50], [32.0, -31], [35.8, -31], [38.6, -48]], start=6.5, lo=300, fin=1.2, fout=1.4)
one("thunder11", 14.36, 29.75, -13, 13.2, 5.5, hi=900, pan=0.35, fin=0.9, fout=3)  # the flash at 27.40, eight hundred metres off
one("thunder6", 1.38, 32.12, -4.5, 0.5, 6.5, pan=-0.2, air=0.12, secs=2.6, dark=1500, fin=0.35, fout=2.6)  # the strikes at 31.42 and 31.84
one("thunder1", 3.53, 38.75, -9, 2.2, 7.0, hi=2600, pan=0.15, fin=0.5, fout=4)  # the one on the phone, 37.92

# ---- dusk in Cairo, then the world a breath at a time
bed("dawn-yell", 50.4, 55.4, -40, start=6, lo=1500, hi=6000, fin=0.8, fout=0.6)
bed("foreststream", 58.6, 60.4, -40, start=101, hi=2400, fin=0.2, fout=0.8)

# ---- Trondheim: the song stops; a river, a little wind, and the lights
bed("wind", 60.0, 69.9, [[60, -50], [62.6, -36], [66, -34.5], [67.6, -30], [68.7, -28], [69.9, -50]], start=40, hi=1400, fin=1.2, fout=1.2)
bed("foreststream", 60.2, 69.4, [[60.2, -50], [62.8, -35], [67.5, -36], [69.4, -50]], start=150, lo=200, hi=5200, fin=1.2, fout=1.4)

out = band(mix, 28) + band(music, 24)
out *= db(1.2)
# a soft ceiling, never a hard one
c = db(-1.2)
k = np.minimum(1, c / np.maximum(abs(out).max(0), c))
w = int(0.004 * SR)
pad = np.pad(k, (w, w), mode="edge")
k = np.lib.stride_tricks.sliding_window_view(pad, 2 * w + 1)[:, :: 4].min(1)
b = np.hanning(2 * w + 1)
k = np.convolve(np.pad(k, (w, w), mode="edge"), b / b.sum(), "valid")
out = np.clip(out * k, -c, c)
out[:, -int(0.8 * SR) :] *= np.linspace(1, 0, int(0.8 * SR))
with wave.open(OUT, "wb") as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(SR)
    f.writeframes((out.T * 32767 + rng.uniform(-0.5, 0.5, out.T.shape)).astype("<i2").tobytes())
for a in range(-12, 80, 4):
    i = int((a + LEAD) * SR)
    j = slice(i, i + 4 * SR)
    print(f"{a:4d}  all {20 * np.log10(level(out[:, j])):6.1f}  peak {20 * np.log10(abs(out[:, j]).max() + 1e-9):6.1f}  places {20 * np.log10(level(mix[:, j])):6.1f}  song {20 * np.log10(level(music[:, j])):6.1f}  held {20 * np.log10(k[j].min()):5.1f}")
