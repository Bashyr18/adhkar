"""The sound of The Field's moving test: python sound.py RECORDINGS_DIR OUT.wav     Real recordings only (NOTICE.md names each).
Three pieces, on the clock of the test: the fall from D, the search from S, the rise from U. The tools are film-sound.py's own."""
import os, sys, wave

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, "../film-sound.py"), encoding="utf8").read()
D, S, U, LAST = 0.0, 11.2, 23.0, 33.8
head = src.split("# ---- the last of the night")[0].replace("48000, 12.0, 80.0", f"48000, 0.0, {LAST}").replace("__file__", repr(os.path.join(HERE, "../film-sound.py")))
exec(compile(head, "film-sound.py", "exec"))
exec(src[src.index("def under(") : src.index("def slow(")])


# ---- the fall. A room at night: hardly anything. A finger; and the squares come up like a crop
bed("wind", D, D + 4.2, [[0, -66], [1, -56], [3, -52], [4.2, -60]], start=30, hi=260, fin=0.8, fout=1)
one("drops2", 4.51, D + 1.6, -19, 4.45, 0.5, lo=120, hi=1500, fin=0.004, fout=0.3)
bed("tallgrass", D + 1.8, D + 4.6, [[1.8, -56], [2.6, -38], [3.4, -35], [4.6, -50]], start=31, lo=400, hi=7000, fin=0.4, fout=0.8)
# down: the wind is under us, then round us, then gone as we level out
bed("whistle", D + 2.9, D + 7.5, [[2.9, -58], [4.2, -38], [5.6, -26], [6.5, -23], [7.0, -33], [7.5, -60]], start=54.0, hi=6500, fin=0.8, fout=0.4, pan=[[3, 0.3], [5, -0.3], [6.6, 0]])
bed("windtrees", D + 3.4, D + 7.4, [[3.4, -54], [5.2, -33], [6.5, -27], [7.0, -38], [7.4, -60]], start=1.0, lo=90, hi=2600, fin=0.8, fout=0.4)
# and we are over water at first light
bed("foreststream", D + 7.1, S + 0.1, [[7.1, -58], [8.0, -39], [9.6, -34], [11.4, -37]], start=62, lo=180, hi=5200, fin=0.5, fout=0.5, pan=0.08)
bed("dawn-yell", D + 7.7, S + 0.1, [[7.7, -52], [9, -37], [11.4, -37]], start=32, lo=1300, fin=0.8, fout=0.5, pan=-0.3)
bed("tallgrass", D + 7.9, S + 0.1, [[7.9, -56], [9.5, -41], [11.4, -40]], start=8, lo=300, fin=0.8, fout=0.5)
one("robin", 1.21, D + 9.7, -21, 0.0, 2.3, lo=1000, pan=0.5, air=0.3)

# ---- the search. Night insects by the thousand; at each letter a breath, and there are fewer. Then nothing at all
TYPED = [(1.5, 6236 - 1925), (2.05, 1346), (2.55, 284), (3.0, 116), (3.4, 42), (3.95, 38), (4.25, 80), (4.52, 14), (4.78, 1), (5.35, 2), (5.85, 1)]
steps, now = [[S, -60], [S + 0.8, -34]], -34.0
for i, (t, gone) in enumerate(TYPED):
    steps.append([S + t, now])
    now -= 2.9
    steps.append([S + t + 0.22, now])
    loud = -13 - 1.5 * i + (i % 3) * 0.7
    k = 14.2 + (i * 5.3) % 60
    one("windtrees", k + 0.05, S + t + 0.05, loud - 5, k, 0.62, lo=420, hi=3600, pan=(-0.5, 0.35, 0.1, -0.25, 0.5)[i % 5], fin=0.03, fout=0.5, air=0.18, secs=1.1, dark=2600)
steps += [[S + 6.5, -90], [S + 12, -90]]
bed("crickets", S, S + 6.4, steps, start=5, fin=0.6, fout=0.5)
# when we have reached it: the smallest air there is, so that the ear knows it is not deaf
bed("wind", S + 9.0, U + 0.1, [[S + 9, -74], [S + 10.4, -52], [U, -52]], start=52, hi=420, fin=1, fout=0.6)

# ---- the rise. Dry wheat at the ear, morning, then all of it going down away from us and shut behind glass
SHUT = [[U + 4.6, 0], [U + 5.8, 1]]
bed("tallgrass", U, U + 5.6, [[U, -44], [U + 0.8, -30], [U + 2, -32], [U + 4, -44], [U + 5.6, -60]], start=40, lo=260, fin=0.6, fout=1)
bed("dawn-bryce", U, U + 6.4, [[U, -46], [U + 1, -36], [U + 3, -40], [U + 6.4, -58]], start=1, lo=900, fin=0.6, fout=1, shut=SHUT, pan=0.3)
bed("windtrees", U + 1.6, U + 8.0, [[U + 1.6, -52], [U + 3.6, -32], [U + 4.8, -29], [U + 6, -38], [U + 8, -58]], start=40, lo=80, hi=3800, fin=0.8, fout=1.2, shut=SHUT)
bed("wind", U + 5.0, LAST, [[U + 5, -58], [U + 7.4, -50], [U + 10.8, -54]], start=30, hi=260, fin=1, fout=0.8)
one("thrush", 1.42, U + 9.3, -24, 1.0, 1.7, lo=900, hi=2600, pan=0.6, air=0.9, secs=0.7, dark=1800)

hits, _ = under(hits, -6.5)
out, k = under((band(mix, 28) + band(hits, 26)) * db(5), -1.5)
out[:, -int(0.6 * SR) :] *= np.linspace(1, 0, int(0.6 * SR))
with wave.open(OUT, "wb") as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(SR)
    f.writeframes((np.clip(out, -1, 1).T * 32767 + rng.uniform(-0.5, 0.5, out.T.shape)).astype("<i2").tobytes())
for a in range(0, int(LAST)):
    j = slice(a * SR, (a + 1) * SR)
    print(f"{a:3d} {20 * np.log10(level(out[:, j])):6.1f} peak {20 * np.log10(abs(out[:, j]).max() + 1e-9):6.1f}", end="\n" if a % 4 == 3 else "  |  ")
print()
