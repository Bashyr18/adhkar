"""Blocks of a finished film that change in one frame far more than before or after it: something appeared or vanished.
Every fast move is listed too, so look at each before believing it:  python pop.py FROM TO [FILM.mp4]   (seconds of the film)"""
import subprocess, sys, numpy as np
a,b=float(sys.argv[1]),float(sys.argv[2]); W,H=640,360
p=subprocess.run(["ffmpeg","-v","error","-ss",str(a),"-to",str(b),"-i",sys.argv[3] if len(sys.argv) > 3 else "dist/Adhkar-film-wide.mp4","-vf",f"scale={W}:{H},format=gray","-f","rawvideo","-"],capture_output=True).stdout
f=np.frombuffer(p,np.uint8).reshape(-1,H,W).astype(np.float32)
f=f.reshape(len(f),H//20,20,W//20,20)
raw=f.transpose(0,1,3,2,4)
d=np.abs(raw[1:]-raw[:-1]).mean((3,4))
for i in range(2,len(d)-2):
    n=np.maximum(np.maximum(d[i-1],d[i+1]),np.maximum(d[i-2],d[i+2]))
    r=(d[i]>12)&(d[i]>3*n+3)
    if r.sum()>=1:
        y,x=np.argwhere(r)[0]; print(f"{a+(i+1)/30:.2f}s frame {round(a*30)+i+1} blocks {r.sum()} max {d[i][r].max():.0f} at {x*80},{y*80}")
