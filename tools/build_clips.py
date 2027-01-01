"""Two recordings that are parts of the Ḥiṣn al-Muslim recordings (hisnmuslim.com), cut to the sample for web/audio:

  azeem.mp3           "Subḥānallāhi-l-ʿAẓīmi wa biḥamdih", from within entry 259
  evening-fitrah.mp3  entry 90 begun with "amsaynā", the reciter's own word from entry 78: the two are joined on the
                      "n" that aṣbaḥnā and amsaynā share

    python tools/build_clips.py        (needs numpy and ffmpeg)

Each was heard by a speech recogniser after it was cut."""
import os, subprocess, urllib.request
import numpy as np

SR, ROOT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
BOX = os.path.join(ROOT, 'build', 'clips')
os.makedirs(BOX, exist_ok=True)


def entry(n):
    f = os.path.join(BOX, 'h%d.mp3' % n)
    if not os.path.exists(f):
        u = urllib.request.Request('https://www.hisnmuslim.com/audio/ar/%d.mp3' % n, headers={'User-Agent': 'curl/8.0'})
        open(f, 'wb').write(urllib.request.urlopen(u, timeout=40).read())
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(raw.stdout, np.float32).copy()


def at(t): return int(t * SR)
def level(s): return np.sqrt((s ** 2).mean())


def save(x, name, rise, fall):
    a, b = at(rise), at(fall)
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.linspace(1, 0, b) ** 2
    x = np.concatenate([np.zeros(at(.12), np.float32), x]).astype(np.float32)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-19.5:TP=-2:LRA=11:linear=true',
                    '-ar', str(SR), '-ac', '1', '-b:a', '96k', '-map_metadata', '-1', os.path.join(ROOT, 'web', 'audio', name)], input=x.tobytes(), check=True)


save(entry(259)[at(4.043):at(7.45)], 'azeem.mp3', .012, .35)

word, rest = entry(78), entry(90)[:at(22.45)]
word *= min(1.15, max(.7, level(rest[at(1.35):at(1.45)]) / level(word[at(16.50):at(16.62)])))
n, here, there = at(.022), at(16.705), at(1.262)
tail = word[here:here + n]
off = max(range(-at(.006), at(.006)), key=lambda d: float((tail * rest[there + d:there + d + n]).sum()))  # the waves in step
s, r = there + off, np.linspace(0, np.pi / 2, n)
save(np.concatenate([word[at(16.145):here], tail * np.cos(r) ** 2 + rest[s:s + n] * np.sin(r) ** 2, rest[s + n:]]), 'evening-fitrah.mp3', .005, .1)
