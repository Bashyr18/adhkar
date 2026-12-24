"""Reads a song before anything is timed to it: python song.py TRACK [FROM] [TO]
Its hits (seconds, strength), its quiet places, and where its phrases end. Every turn of the film is put on one of these."""
import subprocess
import sys

import numpy as np

SR, H, W = 24000, 240, 1024
a, b = float(sys.argv[2]) if len(sys.argv) > 2 else 0, float(sys.argv[3]) if len(sys.argv) > 3 else 1e9
r = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(a), "-i", sys.argv[1], *(["-t", str(b - a)] if b < 1e9 else []), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
x = np.frombuffer(r, "<f4")
F = np.array([np.log1p(200 * abs(np.fft.rfft(x[i : i + W] * np.hanning(W)))) for i in range(0, len(x) - W, H)])
d = np.maximum(0, F[2:] - F[:-2])[:, :260].sum(1)
d /= np.median(d)
at = lambda i: a + (i * H + W / 2) / SR
hits = [(at(i + 1), d[i]) for i in range(8, len(d) - 8) if d[i] == d[i - 8 : i + 9].max() and d[i] > 2.4]
print("hits:", " ".join(f"{t:.2f}({v:.1f})" for t, v in hits))
q = SR // 4
e = np.array([20 * np.log10(np.sqrt((x[i : i + q] ** 2).mean()) + 1e-9) for i in range(0, len(x) - q, q)])
m = np.median(e)
runs, i = [], 0
while i < len(e):
    j = i
    while j < len(e) and e[j] < m - 6:
        j += 1
    if j - i >= 2:
        runs.append((a + i / 4, a + j / 4, e[i:j].min() - m))
    i = max(j, i + 1)
print("quiet:", " ".join(f"{p:.1f}-{s:.1f}({v:.0f} dB)" for p, s, v in runs) or "never for half a second")
v = F[:, 21:153].mean(1)
v = np.convolve(v, np.ones(15) / 15, "same")
ends = [at(i) for i in range(60, len(v) - 60) if v[i] == v[i - 60 : i + 61].min() and v[i] < np.median(v) - 0.4]
print("breaths (a phrase has just ended):", " ".join(f"{t:.1f}" for t in ends))
