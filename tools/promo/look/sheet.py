"""A contact sheet that can be read: python sheet.py OUT.jpg COLUMNS WIDTH FRAME...  (or  DIR@STEP  for every STEPth frame of
a folder, or  FILM.mp4@SECONDS  for a frame every so many seconds). Each picture carries its name."""
import glob
import os
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw

out, cols, w, *what = sys.argv[1:]
cols, w, all_, tmp = int(cols), int(w), [], None
for x in what:
    p, _, step = x.partition("@")
    if os.path.isdir(p):
        all_ += sorted(glob.glob(p + "/*.jpg"))[:: int(step or 1)]
    elif p.endswith(".mp4"):
        tmp = tempfile.mkdtemp()
        subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-vf", f"fps=1/{step or 2},scale={w}:-2", "-q:v", "2", tmp + "/%04d.jpg"], check=True)
        for i, f in enumerate(sorted(glob.glob(tmp + "/*.jpg"))):
            g = f"{tmp}/{i * float(step or 2):06.2f}s.jpg"
            os.replace(f, g)
            all_.append(g)
    else:
        all_.append(p)
ims = [Image.open(f).convert("RGB") for f in all_]
h = max(round(w * i.height / i.width) for i in ims)
s = Image.new("RGB", (cols * w, -(-len(ims) // cols) * h))
for n, (f, i) in enumerate(zip(all_, ims)):
    i = i.resize((w, round(w * i.height / i.width)), Image.LANCZOS)
    ImageDraw.Draw(i).text((8, 6), os.path.splitext(os.path.basename(f))[0], fill="white", stroke_width=2, stroke_fill="black")
    s.paste(i, (n % cols * w, n // cols * h))
s.save(out, quality=90)
print(len(ims), "pictures,", s.size)
