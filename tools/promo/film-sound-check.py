"""Proves the soundtrack: STEMS=stems.npz python film-sound.py RECORDINGS out.wav, then
python film-sound-check.py stems.npz out.wav [picture.png]

Ears still decide. This finds what ears miss on a tired evening: a cut in the song, singing pulled down by thunder, words of
the adhan under music, a click, a side that vanishes on a phone's one speaker, a sound off its picture."""

import os
import re
import subprocess
import sys

import numpy as np

SR, LEAD = 48000, 12.0
HERE = os.path.dirname(os.path.abspath(__file__))
z = np.load(sys.argv[1])
rest, music, call, held = (z[k].astype("f8") for k in ("rest", "music", "call", "held"))
bad = 0


def say(ok, what):
    global bad
    bad += not ok
    print("  ok " if ok else "FAIL ", what)


def dbs(x):
    return 20 * np.log10(np.sqrt((x**2).mean()) + 1e-9)


def cut(x, a, b):
    return x[:, int((a + LEAD) * SR) : int((b + LEAD) * SR)]


def band(x, lo, hi):
    f = np.fft.rfftfreq(x.shape[-1], 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) * ((f > lo) & (f < hi)), x.shape[-1])


# 1. how loud, and how high
r = subprocess.run(["ffmpeg", "-nostats", "-i", sys.argv[2], "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
r = r[r.rindex("Summary") :]
lufs, lra, tp = (float(re.search(k + r":\s+(-?[\d.]+)", r)[1]) for k in ("I", "LRA", "Peak"))
say(-15 <= lufs <= -13.5, f"loudness {lufs} LUFS (-14 is what YouTube plays at), range {lra} LU")
say(tp <= -0.9, f"true peak {tp} dBTP")

# 2. the song is the recording: every half second sits at the same place in it, at the same level
b = subprocess.run(["ffmpeg", "-v", "error", "-i", os.environ.get("MUSIC", os.path.join(HERE, "ramadan-track.mp3")), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
song = np.frombuffer(b, "f4").reshape(-1, 2).T.astype("f8")
lags, gains = [], []
for t in np.arange(13.5, 76.5, 0.5):
    x = cut(music, t, t + 0.5).mean(0)
    i, m = int((t + 26.9) * SR), 2400
    y = song[:, i - m : i + len(x) + m].mean(0)
    n = 1 << 16
    c = np.fft.irfft(np.fft.rfft(y, n) * np.conj(np.fft.rfft(x, n)), n)[: 2 * m + 1]
    k = int(c.argmax())
    lags.append(k - m)
    q = y[k : k + len(x)]
    gains.append(20 * np.log10(abs((x * q).sum() / (q * q).sum())))
say(max(lags) - min(lags) <= 2, f"the song is one run: place in the recording moves {(max(lags) - min(lags)) / SR * 1000:.2f} ms over 63 seconds")
say(np.ptp(gains) < 0.3, f"and one level: it moves {np.ptp(gains):.2f} dB")
h = held[int((12.9 + LEAD) * SR / 48) :]
say(h.min() > 10 ** (-1.5 / 20), f"the ceiling pulls the singing down by {-20 * np.log10(h.min()):.2f} dB at most, {100 * (h < 0.99).mean():.1f}% of the time")

# 3. no music over the words of the adhan
e = np.array([dbs(cut(call, t, t + 0.1)) for t in np.arange(-8, 14, 0.1)])
last = -8 + 0.1 * np.nonzero(e > e.max() - 13)[0].max()  # after this only the tail of the word is left
over = [t for t in np.arange(-8, last, 0.1) if dbs(cut(music, t, t + 0.1)) > -60 and dbs(cut(music, t, t + 0.1)) > dbs(cut(call, t, t + 0.1)) - 14]
say(not over, f"the takbir's last word fades at {last:.1f}; the song is under it by 14 dB until then" + (f", but not at {over[0]:.1f} to {over[-1]:.1f}" if over else ""))

# 4. the voice stands clear of the weather in its own range
clear = [(dbs(band(cut(music, t, t + 1), 500, 4200)) - dbs(band(cut(rest, t, t + 1), 500, 4200)), t) for t in np.arange(13, 77, 1.0)]
say(min(clear)[0] > 6, f"the singing is above the weather by {min(clear)[0]:.0f} dB at the closest, at {min(clear)[1]:.0f} s")
quiet = [t for d, t in clear if d > 32 and not 41 < t < 50 and t < 68]
print("      the places cannot be heard under the song at:", " ".join(f"{t:.0f}" for t in quiet) or "none")

# 5. one speaker
loss = [(dbs(cut(rest + music, t, t + 1).mean(0)) - dbs(cut(rest + music, t, t + 1)), t) for t in np.arange(-11, 78, 1.0)]
say(min(loss)[0] > -4.5, f"on one speaker the most that is lost is {-min(loss)[0]:.1f} dB, at {min(loss)[1]:.0f} s")

# 6. no clicks: a jump between two samples far beyond its neighbours
x = np.abs(np.diff(rest.mean(0), 3))
n = len(x) // 480
x = x[: n * 480].reshape(n, 480)
near = np.maximum(np.median(x, 1), 1e-7)
ks = np.nonzero((x.max(1) > 60 * near) & (x.max(1) > 2e-3))[0]
print("      sharp edges to listen to:", " ".join(f"{k * 480 / SR - LEAD:.2f}" for k in ks) or "none")

# 7. each thunder after its own light: the steepest rise of the low end near where it should fall
low = band(rest, 25, 400).mean(0)
v = np.array([np.sqrt((low[i : i + 480] ** 2).mean()) for i in range(0, len(low) - 480, 480)])
for light, want in ((31.42, 32.12), (37.92, 38.75)):
    i = int((want - 0.6 + LEAD) * 100)
    w = v[i : i + 120]
    got = want - 0.6 + (np.argmax(w[8:] - w[:-8]) + 4) / 100
    say(light + 0.2 < got < light + 1.4, f"light at {light}, thunder rises at {got:.2f}: {(got - light) * 343:.0f} m away")

if len(sys.argv) > 3:
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", sys.argv[2], "-lavfi", "showspectrumpic=s=2208x640:legend=0:scale=log:fscale=log:drange=90", sys.argv[3]], check=True)
print("FAILED" if bad else "all good", bad or "")
sys.exit(bool(bad))
