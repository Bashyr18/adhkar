"""Draws the sun's glare for Today (web/sky.css): what a bright light does in the eye. A core, the wide soft fall of light
round it, and many fine uneven rays. Kept as warm white with its own alpha.
   python tools/art/glare.py  ->  web/img/today/glare.webp"""
import os
import numpy as np
from PIL import Image

N = 560
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web', 'img', 'today', 'glare.webp')
rng = np.random.default_rng(19)
y, x = (np.mgrid[0:N, 0:N] + 0.5) / N * 2 - 1
r, a = np.hypot(x, y), np.arctan2(y, x)
rays = np.zeros_like(r)
for i in range(64):
    big = i < 7
    at = rng.uniform(-np.pi, np.pi)
    long = rng.uniform(0.62, 0.98) if big else rng.uniform(0.2, 0.62)
    thin = rng.uniform(0.006, 0.011) if big else rng.uniform(0.004, 0.012)
    d = np.abs((a - at + np.pi) % (2 * np.pi) - np.pi)
    # a ray keeps its width and dies away along its length
    off = np.where(d < np.pi / 2, np.sin(np.minimum(d, np.pi / 2)) * r, 9)
    rays += rng.uniform(0.55, 1) * (0.95 if big else 0.5) * np.exp(-((off / (thin * (0.5 + r))) ** 2)) * np.clip(1 - r / long, 0, 1) ** 1.7
halo = 0.055 / (r * r * 14 + 0.06) * np.clip(1 - r, 0, 1) ** 1.5
v = 1 - np.exp(-(rays * np.clip(r / 0.05, 0, 1) + halo))
v *= np.clip((1 - r) / 0.12, 0, 1)
im = np.zeros((N, N, 4), np.uint8)
im[..., :3] = (255, 244, 216)
im[..., 3] = np.round(255 * np.clip(v + rng.uniform(-0.5, 0.5, v.shape) / 255, 0, 1))
Image.fromarray(im).save(OUT, quality=60, alpha_quality=82, method=6)
print(os.path.getsize(OUT) // 1024, 'KB')
