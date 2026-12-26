"""Bakes the paintings as the page used to print them: grayscale(1) contrast(1.1) brightness(1.75).

The deck lays each one over its book's colour with background-blend-mode: multiply, so the grey is
all that is needed there, and the browser never has to run a filter while the page moves.
Run after changing anything in src/assets/scenes:  python3 scripts/ink.py
"""
import glob
import os

from PIL import Image

LUT = [max(0, min(255, round(((v / 255) * 1.1 - 0.05) * 1.75 * 255))) for v in range(256)]
OUT = "src/assets/scenes/ink"

os.makedirs(OUT, exist_ok=True)
for f in sorted(glob.glob("src/assets/scenes/*.webp")):
    p = os.path.join(OUT, os.path.basename(f))
    Image.open(f).convert("L").point(LUT).convert("RGB").save(p, "WEBP", quality=84, method=6)
    print(f"{os.path.basename(f):26s} {os.path.getsize(f) // 1024:4d} kB -> {os.path.getsize(p) // 1024:4d} kB")
