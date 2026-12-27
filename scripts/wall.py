#!/usr/bin/env python3
"""Works out the wall behind the lamp in the footer, by night: src/assets/him/wall.webp

A painted brick wall, and one lamp in front of it. The light leaves the shade at the top and at the
bottom, which draws the two arcs a table lamp throws on a wall, and it grazes the bricks, which shows
their edges. Lengths are in lamp drawings: 1 is the width of the drawing in `Desk.tsx`.

    python3 scripts/wall.py      (needs Pillow and numpy)
"""
import numpy as np
from PIL import Image

LEFT, RIGHT, UP, DOWN = 3.0, 1.5, 1.5, 0.25  # how far the picture reaches from the lamp's foot
PX = 380                                     # pixels to one drawing of the lamp
SS = 2                                       # worked out at twice the size, then made smaller
OUT = "src/assets/him/wall.webp"
rng = np.random.default_rng(10)

w, h = int((LEFT + RIGHT) * PX * SS), int((UP + DOWN) * PX * SS)
x = np.linspace(-LEFT, RIGHT, w, dtype=np.float32)[None, :].repeat(h, 0)
y = np.linspace(UP, -DOWN, h, dtype=np.float32)[:, None].repeat(w, 1)


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(cells):
    """Soft noise, `cells` bumps to one lamp."""
    gx, gy = int((LEFT + RIGHT) * cells) + 3, int((UP + DOWN) * cells) + 3
    small = Image.fromarray(rng.random((gy, gx), dtype=np.float32))
    return np.asarray(small.resize((w, h), Image.BICUBIC)) * 2 - 1


# ── the bricks ──
BW, BH, GAP = 0.33, 0.1, 0.012
wob = noise(9) * 0.0022 + noise(30) * 0.0011
row = np.floor((y + 0.013) / BH).astype(int)
shift = np.where(row % 2 == 0, 0.0, 0.5)
col = np.floor(x / BW + shift).astype(int)
u = (x / BW + shift - col - 0.5) * BW + wob          # from the middle of the brick
v = ((y + 0.013) / BH - row - 0.5) * BH + np.roll(wob, 300, 1)
key = (row * 977 + col * 131) % 4096
table = rng.random((4096, 4)).astype(np.float32) * 2 - 1
lift, tilt_x, tilt_y, tone = (table[key, i] for i in range(4))
edge = np.minimum(BW / 2 - GAP / 2 - np.abs(u), BH / 2 - GAP / 2 - np.abs(v))  # how far inside its edge
brick = smooth(-0.0045, 0.0065, edge)
high = brick * (0.0062 + lift * 0.0009 + u * tilt_x * 0.007 + v * tilt_y * 0.016)
high += noise(16) * 0.0009 + noise(44) * 0.0006 + noise(110) * 0.00032 + noise(230) * 0.00014
pits = smooth(0.5, 0.86, noise(60)) * smooth(-0.2, 0.5, noise(8))  # small chips, here and there
high -= pits * 0.0011
step = 1 / (PX * SS)
dy, dx = np.gradient(high, step)
n = np.stack([-dx, dy, np.ones_like(high)])           # y runs down in the picture and up on the wall
n /= np.sqrt((n * n).sum(0))
hollow = 0.76 + 0.24 * brick                         # little light finds its way between two bricks

# ── the lamp ── (its measures are those of the drawing: 400 wide, its foot at 330)
BULB, FAR = 0.52, 0.225
TOP, BOTTOM = (330 - 62) / 400, (330 - 166) / 400
R_TOP, R_BOTTOM = 36 / 400, 84 / 400


def lit(px, py, pz, soft):
    """How much of a light at that point falls on every part of the wall, and how squarely."""
    lx, ly = px - x, py - y
    r2 = lx * lx + ly * ly + pz * pz + soft
    r = np.sqrt(r2)
    facing = np.clip((n[0] * lx + n[1] * ly + n[2] * pz) / r, 0, None)
    return facing / r2


side = np.sqrt(x * x + FAR * FAR)
down = smooth(0.8, 1.16, (R_BOTTOM / (BULB - BOTTOM)) * np.clip(BULB - y, 0, None) / side)
up = smooth(0.78, 1.2, (R_TOP / (TOP - BULB)) * np.clip(y - BULB, 0, None) / side)
direct = lit(0, BULB, FAR, 0.012)
light = direct * (down * 0.115 + up * 0.15) + lit(0, BULB, FAR + 0.1, 0.05) * 0.026
light *= hollow * (1 - 0.22 * pits)

# ── what is seen of it ──
paint = (np.array([0xB2, 0x47, 0x25]) / 255) ** 2.2 * (1 + (tone * 0.17 + noise(14) * 0.1 + noise(90) * 0.06)[..., None])
seen = paint * light[..., None] * np.array([1.42, 1.2, 0.86]) * 1.75
seen = seen / (1 + 0.42 * seen.max(-1, keepdims=True))  # the brightest part keeps its colour
rgb = np.clip(seen, 0, 1) ** (1 / 2.2)

# where hardly any light arrives the page itself is seen, and the picture has no edge
bright = rgb.max(-1)
a = smooth(0.035, 0.24, bright) * smooth(-DOWN, -DOWN + 0.02, y) * smooth(-LEFT, -LEFT + 0.6, x) * smooth(RIGHT, RIGHT - 0.35, x) * smooth(UP, UP - 0.3, y)
a *= smooth(-0.0005, 0.0005, y)                       # the wall ends where the desk begins
full = np.dstack([rgb, a])
full = full.reshape(h // SS, SS, w // SS, SS, 4).mean((1, 3))
Image.fromarray((np.clip(full, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA").save(OUT, quality=62, alpha_quality=70, method=6)
print(OUT, (w // SS, h // SS), f"foot at {LEFT / (LEFT + RIGHT) * 100:.3f}% {UP / (UP + DOWN) * 100:.3f}%")
