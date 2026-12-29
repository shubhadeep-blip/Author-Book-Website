"""Cuts the sounds of the site out of the recordings they come from.

    python3 -I scripts/sounds.py <folder with the recordings, each named <number>.mp3>

Every recording was given to the public domain (CC0) on freesound.org; its page is
freesound.org/s/<number>/, and docs/PRD.md lists who made it. They are not in the repository.
Needs numpy and ffmpeg. Writes src/assets/sound/book.mp3 and night.mp3, and src/takes.ts,
which says where in the files each take lies and when in it the thing happens.

What is done to each: a piece is cut out, the hum below the voice of the thing and the hiss of the
room are taken away, sharp points are rounded, and all are made equally loud to the ear. Then it is
laid so that it happens when it is seen: a page swells as the leaf stands up, a board claps when it
lands. How loud each is on the site is decided in src/audio.ts.
"""
import pathlib, subprocess, sys, tempfile, wave
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
SR = 48000
LOUD, PEAK = -20.0, -2.5  # of every take: how loud at its loudest eighth of a second (A-weighted), and its highest point, in dB

amp = lambda db: 10 ** (db / 20)
dB = lambda v: 20 * np.log10(np.maximum(v, 1e-9))


# ── reading, filtering, cleaning ──
def read(folder, no, cache={}):
    if no not in cache:
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(folder / f"{no}.mp3"), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
        cache[no] = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)
    return cache[no]


def shaped(x, curve):
    """Every frequency multiplied by curve(frequency), without moving anything in time."""
    pad = SR // 4
    y = np.pad(x, pad)
    f = np.maximum(np.fft.rfftfreq(len(y), 1 / SR), 1)
    return np.fft.irfft(np.fft.rfft(y) * curve(f), len(y))[pad : pad + len(x)]


low_cut = lambda at, steep=3: lambda f: 1 / np.sqrt(1 + (at / f) ** (2 * steep))
high_cut = lambda at, steep=2: lambda f: 1 / np.sqrt(1 + (f / at) ** (2 * steep))
shelf = lambda at, db, up: lambda f: 1 + (amp(db) - 1) / (1 + ((at / f) if up else (f / at)) ** 4)  # above (up) or below `at`


def ear(f):  # A-weighting: how sensitive the ear is at each frequency
    s = f * f
    return 1.2589 * 12194**2 * s * s / ((s + 20.6**2) * np.sqrt((s + 107.7**2) * (s + 737.9**2)) * (s + 12194**2))


def without_room(no, x, cache={}):
    """The steady noise of the room it was recorded in, turned down where nothing else is heard."""
    if no in cache:
        return cache[no]
    N, H = 1024, 256
    w = np.hanning(N + 1)[:-1]
    y = np.pad(x, N)
    at = np.arange(0, len(y) - N, H)
    X = np.fft.rfft(np.stack([y[a : a + N] for a in at]) * w, axis=1)
    P = np.abs(X) ** 2
    lively = P.sum(1) > 1e-10  # not the digital silence some of them have
    noise = np.percentile(P[lively], 12, axis=0) * 2.2
    box = lambda a, n, ax: np.apply_along_axis(lambda v: np.convolve(v, np.ones(n) / n, "same"), ax, a)
    g = np.clip(1 - 2.0 * noise / np.maximum(box(box(P, 3, 0), 5, 1), 1e-14), 0, 1)
    g = np.maximum(box(g, 3, 0), amp(-15))
    out, norm = np.zeros(len(y)), np.zeros(len(y))
    for a, f in zip(at, np.fft.irfft(X * g, N, axis=1)):
        out[a : a + N] += f * w
        norm[a : a + N] += w * w
    cache[no] = (out / np.maximum(norm, 1e-3))[N : N + len(x)]
    return cache[no]


def slower(x, rate):
    if rate == 1:
        return x
    # through the frequencies, so that nothing is added at the top
    n = int(round(len(x) / rate))
    F = np.fft.rfft(x)
    G = np.zeros(n // 2 + 1, complex)
    k = min(len(F), len(G))
    G[:k] = F[:k]
    return np.fft.irfft(G, n) * n / len(x)


def faded(x, into, out):
    x = x.copy()
    a, b = min(int(into * SR), len(x) // 2), min(int(out * SR), len(x) // 2)
    x[:a] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / max(a, 1))
    x[len(x) - b :] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(b) / max(b, 1))
    return x


def loudness(x):
    p = np.convolve(shaped(np.pad(x, SR // 8), ear) ** 2, np.ones(SR // 8) / (SR // 8), "same")
    return dB(np.sqrt(p.max()))


def rounded(x, top):
    """The highest points brought down to `top`, smoothly, a little before they come."""
    n, m = int(0.002 * SR), int(0.03 * SR)
    need = np.minimum(1, top / np.maximum(np.abs(x), 1e-9))
    need = np.lib.stride_tricks.sliding_window_view(np.pad(need, (n, n + m), constant_values=1), 2 * n + m).min(1)[: len(x)]
    ramp = np.hanning(2 * n + 1)
    return x * np.convolve(np.pad(need, n, mode="edge"), ramp / ramp.sum(), "same")[n : n + len(x)]


def level(x, sharp=PEAK - LOUD):
    """`sharp`: how far a point may stand above the rest, in dB. Paper is soft, and crackles if it is let."""
    for _ in range(4):
        x = rounded(x * amp(LOUD - loudness(x)), amp(LOUD + sharp))
    return x


# ── one take ──
class Piece:
    """`no`, from second `a` to `b`. `hit`: when in the recording the thing happens (the highest point within 25 ms of it is taken)."""

    def __init__(self, no, a, b, hit=None, at=None, db=0.0, rate=1.0, low=120, high=None, dull=0.0, thin=0.0, lead=0.0, into=0.012, out=0.09, room=True):
        self.__dict__.update({k: v for k, v in locals().items() if k != "self"})

    def cut(self, folder):
        whole = read(folder, self.no).mean(1)
        if self.room:
            whole = without_room(self.no, whole)
        a = int(self.a * SR)
        x = whole[a : int(self.b * SR)]
        x = shaped(x, low_cut(self.low))
        if self.high: x = shaped(x, high_cut(self.high))
        if self.dull: x = shaped(x, shelf(5000, self.dull, True))
        if self.thin: x = shaped(x, shelf(330, self.thin, False))
        hit = None
        if self.hit is not None:
            h, r = int(self.hit * SR) - a, int(0.025 * SR)
            h0 = max(0, h - r)
            hit = h0 + int(np.argmax(np.abs(x[h0 : h + r])))
            if self.lead:  # the paper before the clap, brought nearer
                g = np.full(len(x), amp(self.lead))
                n = int(0.02 * SR)
                s = max(0, hit - int(0.006 * SR) - n)
                g[s : s + n] = np.linspace(amp(self.lead), 1, n)
                g[s + n :] = 1
                x = x * g
        x = faded(x, self.into, self.out)
        x = slower(x, self.rate)
        x = x * amp(-loudness(x))  # so that `db` compares how loud its pieces are
        return x, None if hit is None else int(hit / self.rate)


def take(folder, pieces, hit=None, start=0.0, middle=None, sharp=PEAK - LOUD):
    """Its pieces laid over one another. The hit of the first comes at `hit`; or its middle, weighed by loudness, at `middle`; or it begins at `start`."""
    laid = []
    for p in pieces if isinstance(pieces, list) else [pieces]:
        x, h = p.cut(folder)
        if p.at is not None: begin = p.at * SR - (h or 0)
        elif hit is not None: begin = hit * SR - h
        elif middle is not None:
            e = shaped(x, ear) ** 2
            begin = max(0.0, middle * SR - (e * np.arange(len(e))).sum() / e.sum())
        else: begin = start * SR
        laid.append((int(round(begin)), x * amp(p.db)))
    out = np.zeros(max(b + len(x) for b, x in laid))
    for b, x in laid:
        if b < 0: x, b = faded(x[-b:], 0.008, 0), 0
        out[b : b + len(x)] += x
    return level(out, sharp)


P = Piece
#  name: (takes, how they are laid)
TAKES = {
    # a book in the hand. Its cover is folded back, the leaves move, and the board touches the table 0.95 s in
    "open": (dict(), [
        [P(638382, 0.08, 0.66, at=0.1, rate=0.8, dull=-3, db=-5), P(464994, 1.93, 2.3, hit=1.99, at=0.95, dull=-6)],
        [P(573069, 3.96, 4.62, at=0.1, rate=0.84, db=-5), P(478743, 22.72, 23.05, hit=22.76, at=0.95, dull=-4, thin=-3)],
        [P(573069, 6.58, 7.27, at=0.08, rate=0.84, db=-7), P(478743, 11.8, 12.1, hit=11.85, at=0.95, dull=-4, thin=-3)],
    ]),
    # the leaves fall over, and it claps shut 0.92 s in
    "close": (dict(hit=0.92), [
        [P(573069, 2.6, 3.4, hit=3.05, lead=4, thin=-4), P(638382, 0.09, 0.62, at=0.1, db=-9, dull=-4, into=0.08, out=0.2)],
        [P(573069, 7.62, 8.5, hit=8.14, lead=-6, thin=-4), P(458887, 8.42, 8.95, at=0.1, db=-10, dull=-3, into=0.08, out=0.2)],
        [P(256472, 0.02, 0.8, hit=0.53, thin=-2, dull=-3), P(573069, 4.0, 4.55, at=0.08, db=-9, into=0.08, out=0.2)],
        [P(584868, 0.62, 1.5, hit=1.1, lead=5, thin=-7), P(458887, 11.4, 11.98, at=0.08, db=-13, dull=-3, into=0.08, out=0.2)],
    ]),
    # one leaf: loudest as it stands up, quiet again as it lies down
    "page": (dict(middle=0.39, sharp=13), [P(511402, a, b, rate=0.82, low=200, dull=-2, into=0.03, out=0.12) for a, b in ((0.02, 0.62), (0.72, 1.3), (1.38, 2.06), (2.24, 2.86), (2.9, 3.6))]),
    "lift": (dict(sharp=15), [P(683412, 0.03, 0.62, dull=-2, out=0.2), P(822563, 0.0, 0.6, dull=-2, out=0.15), P(554839, 35.72, 36.35, thin=-2, dull=-3, out=0.2)]),
    "pull": (dict(sharp=15), [P(365527, 2.48, 3.3, dull=-5, out=0.15), P(554839, 5.0, 5.92, dull=-6, into=0.05, out=0.12), P(554839, 11.3, 12.22, dull=-3, into=0.05, out=0.12)]),
    "tuck": (dict(hit=0.3), [P(403569, 10.6, 11.2, hit=10.88, dull=-4, out=0.25), P(403569, 16.45, 17.1, hit=16.74, dull=-5, out=0.3), P(554838, 14.0, 14.62, hit=14.25, thin=-3, out=0.15), P(667385, 0.0, 0.41, hit=0.27, dull=-3, out=0.1)]),
    "laid": (dict(hit=0.03), [
        P(464994, 1.93, 2.4, hit=1.99, dull=-4, thin=-2), P(824382, 1.38, 1.9, hit=1.42, dull=-3, out=0.2), P(824382, 4.37, 4.95, hit=4.41, dull=-3, out=0.2),
        P(824385, 8.57, 9.0, hit=8.62, dull=-3, out=0.15), P(824385, 3.8, 4.2, hit=3.84, dull=-3, out=0.15),
    ]),
    "taken": (dict(sharp=14), [P(365527, 0.28, 0.84, dull=-5, into=0.04, out=0.15), P(365527, 4.18, 4.82, dull=-4, into=0.04, out=0.15), P(109301, 4.28, 4.68, thin=-3, dull=-3, out=0.12)]),
    # the shelf: one book against the next, and all of them
    "shelf": (dict(sharp=14), [
        P(109301, 8.0, 8.38, dull=-3, into=0.04, out=0.12), P(403569, 1.62, 2.02, dull=-5, into=0.04, out=0.12), P(403569, 7.48, 7.86, dull=-7, into=0.03, out=0.14),
        P(365527, 1.84, 2.22, dull=-4, into=0.04, out=0.12), P(109301, 12.72, 13.12, dull=-4, thin=-2, into=0.03, out=0.14),
    ]),
    "gather": (dict(sharp=14), [P(554838, 16.98, 18.62, dull=-2, into=0.06, out=0.25), P(202535, 12.62, 14.1, dull=-6, into=0.08, out=0.3)]),
    "sort": (dict(sharp=14), [P(554838, 13.12, 14.62, thin=-3, dull=-3, into=0.06, out=0.2), P(202535, 11.95, 13.0, dull=-5, into=0.04, out=0.25)]),
    # a sheet as large as the window: the same movement, slower and so deeper
    "poster": (dict(middle=0.36, sharp=12), [P(638382, 0.09, 0.66, rate=0.66, dull=-5, into=0.1, out=0.25), P(573069, 8.94, 9.56, rate=0.7, dull=-4, into=0.1, out=0.25), P(458887, 9.36, 9.98, rate=0.7, dull=-5, into=0.1, out=0.25)]),
    "gloss": (dict(sharp=13), [P(248045, a, b, dull=-3, into=0.03, out=0.12) for a, b in ((0.02, 0.86), (1.94, 2.8), (3.9, 4.92), (7.8, 8.68))]),
    "wheel": (dict(hit=0.02), [P(759132, h - 0.02, h + 0.09, hit=h, high=5200, rate=0.88, out=0.05, into=0.003) for h in (1.383, 4.06, 6.485)]),
    "box": (dict(sharp=15), [P(411188, 5.2, 6.4, thin=-3, dull=-3, into=0.08, out=0.2), P(559301, 0.36, 1.62, dull=-2, into=0.03, out=0.1), P(235807, 2.42, 3.8, thin=-2, into=0.03, out=0.12)]),
    # the lamp on its chain. The switch clicks 0.15 s in, when the string is at its lowest; let go, it clicks back at 0.3 s, softer
    "on": (dict(hit=0.15), [
        [P(541762, 0.205, 0.47, hit=0.355, low=180, dull=-4), P(541762, 0.6, 0.95, hit=0.665, at=0.3, db=-8, low=180, dull=-5)],
        [P(573222, 4.29, 4.64, hit=4.445, low=180, dull=-5), P(573222, 4.74, 4.92, hit=4.768, at=0.3, db=-8, low=180, dull=-5)],
        [P(271467, 3.165, 3.49, hit=3.315, low=180, dull=-5), P(271467, 3.56, 3.85, hit=3.605, at=0.3, db=-8, low=180, dull=-5)],
    ]),
    "off": (dict(hit=0.15), [
        [P(828772, 4.37, 4.9, hit=4.521, low=180, dull=-4), P(828772, 5.03, 5.3, hit=5.057, at=0.3, db=-8, low=180, dull=-4)],
        [P(573222, 10.5, 10.86, hit=10.645, low=180, dull=-5), P(573222, 10.9, 11.1, hit=10.935, at=0.3, db=-10, low=180, dull=-5)],
        [P(271467, 6.74, 7.08, hit=6.895, low=180, dull=-5), P(271467, 7.14, 7.44, hit=7.192, at=0.3, db=-8, low=180, dull=-5)],
    ]),
    "chain": (dict(sharp=15), [P(573222, 0.6, 0.84, low=250, dull=-7, into=0.004), P(573222, 8.24, 8.46, low=250, dull=-7, into=0.004), P(541762, 0.245, 0.342, low=250, dull=-6, into=0.004, out=0.02)]),
    # the highlighter
    "uncap": (dict(hit=0.03), [P(447381, 2.49, 2.72, hit=2.535, low=200, dull=-2), P(447381, 4.88, 5.12, hit=4.935, low=200, dull=-2), P(669920, 0.225, 0.42, hit=0.252, low=200, dull=-4, into=0.004)]),
    "cap": (dict(hit=0.04), [P(683704, 8.42, 8.62, hit=8.475, low=320, dull=-2), P(683704, 13.58, 13.78, hit=13.655, low=320, dull=-2), P(669920, 1.54, 1.7, hit=1.582, low=250, dull=-3)]),
    # a pen, a pencil, paper, a letter, a library's stamp
    "pen": (dict(sharp=13), []),  # single strokes, looked up in `main`
    "tick": (dict(sharp=13), [P(181056, 0.075, 0.37, low=250, dull=-7, out=0.08), P(181052, 0.012, 0.34, low=250, dull=-7, out=0.08)]),
    "sheet": (dict(sharp=12), [P(730078, 0.0, 0.42, low=250, dull=-3, into=0.03, out=0.2), P(444426, 0.17, 0.49, low=250, dull=-9, into=0.03, out=0.08), P(444426, 1.57, 1.89, low=250, dull=-9, into=0.03, out=0.08), P(444426, 2.78, 3.07, low=250, dull=-9, into=0.03, out=0.08)]),
    "post": (dict(hit=0.27), [P(398403, 0.2, 0.75, hit=0.475, lead=6, thin=-3, out=0.15), [P(365503, 1.05, 1.45, hit=1.105, thin=-3, dull=-3, out=0.2), P(444431, 0.35, 0.62, at=0.02, db=-9, low=250, dull=-6, into=0.03, out=0.06)]]),
    "stamp": (dict(hit=0.03), [[P(470710, 0.47, 0.85, hit=0.5, thin=-7, out=0.2), P(448474, 3.11, 3.24, hit=3.163, at=0.03, db=-9, low=300, dull=-4, out=0.06)]]),
    # an old set, from one station to the next
    "radio": (dict(sharp=13), [[P(257948, 0.42, 0.56, hit=0.438, at=0.02, low=200, dull=-3, db=-5), P(552160, a, b, at=0.05, low=250, high=4500, into=0.09, out=0.3, room=False)] for a, b in ((6.62, 7.3), (8.12, 8.78), (10.78, 11.4))]),
}


def strokes(folder, no, want, low):
    """The clearest single strokes of somebody writing."""
    x = shaped(without_room(no, read(folder, no).mean(1)), low_cut(low))
    n = SR // 200
    e = dB(np.sqrt((x[: len(x) // n * n].reshape(-1, n) ** 2).mean(1)))
    e = np.convolve(e, np.ones(3) / 3, "same")
    heard, out, i = e > np.percentile(e, 97) - 17, [], 0
    while i < len(e):
        if heard[i]:
            j = i
            while j < len(e) and heard[j]: j += 1
            long = (j - i) / 200
            if 0.09 <= long <= 0.2: out.append((e[i:j].max() - e[max(0, i - 6) : i + 1].min(), i / 200 - 0.012, j / 200 + 0.02))
            i = j
        i += 1
    return [(a, b) for _, a, b in sorted(out, reverse=True)[:want]]


def loop(x, long, cross):
    """Goes round without a seam: its end is laid over its beginning."""
    n, c = int(long * SR), int(cross * SR)
    y = x[: n + c].copy()
    k = np.sqrt(np.linspace(0, 1, c))
    if y.ndim == 2: k = k[:, None]
    y[:c] = y[:c] * k + y[n : n + c] * k[::-1]
    return y[:n]


def evened(x, window):
    """As loud at every moment as at any other."""
    n = int(window * SR)
    e = np.sqrt(np.convolve(np.pad(x, n, mode="reflect") ** 2, np.hanning(n) / np.hanning(n).sum(), "same")[n:-n])
    return x * (np.median(e) / np.maximum(e, np.median(e) * 0.2))


def marker(folder):
    """The felt pen on its way across the paper, as long as it takes."""
    whole = shaped(read(folder, 351145).mean(1), low_cut(300))
    parts = [evened(whole[int(a * SR) : int(b * SR)], 0.06) for a, b in ((0.06, 0.34), (0.48, 1.04), (1.43, 1.65), (1.94, 2.16), (2.42, 2.62), (2.98, 3.2), (3.56, 3.84))]
    c, out = int(0.05 * SR), parts[0]
    for p in parts[1:]:
        k = np.sqrt(np.linspace(0, 1, c))
        p = p * np.sqrt((out**2).mean() / (p**2).mean())
        out = np.concatenate([out[:-c], out[-c:] * k[::-1] + p[:c] * k, p[c:]])
    out = shaped(out, shelf(5000, -4, True))
    return level(evened(loop(out, len(out) / SR - 0.08, 0.08), 0.12))


# ── the night ──
def night(folder):
    crickets = np.stack([shaped(read(folder, 440574)[:, k], low_cut(420, 4)) for k in (0, 1)], 1)[6 * SR : 24 * SR]
    crickets = loop(crickets, 14, 2)
    crickets *= amp(LOUD - loudness(crickets.mean(1)))
    # the clock that strikes ten: its own ten strokes, a little closer together, so that the last falls as the light goes out
    clock = without_room(394640, read(folder, 394640).mean(1))
    clock = shaped(clock, low_cut(130))
    n = SR // 100
    e = np.sqrt((shaped(clock, low_cut(700))[: len(clock) // n * n].reshape(-1, n) ** 2).mean(1))
    rise = e[3:] / (np.maximum.accumulate(e)[:-3] * 0 + np.convolve(e, np.ones(8) / 8, "same")[:-3] + 1e-5)
    found = []
    for i in np.argsort(-rise * (e[3:] > e.max() * 0.18)):
        t = (i + 3) / 100
        if 21.5 < t < 40.5 and all(abs(t - f) > 1.2 for f in found): found.append(t)
        if len(found) == 10: break
    found.sort()
    every, tail = 0.9, 3.6
    ten = np.zeros(int((9 * every + tail + 0.1) * SR))
    for k, t in enumerate(found):
        a = int(t * SR) - int(0.03 * SR)
        seg = np.abs(clock[a : a + int(0.09 * SR)])
        a += max(0, int(np.argmax(seg > seg.max() * 0.25)) - int(0.008 * SR))  # all begin alike, just before the hammer
        end = found[k + 1] if k < 9 else t + tail
        s = faded(clock[a : int((end - 0.05) * SR)], 0.004, 0.7 if k < 9 else 1.8)
        s = s / np.sqrt((s[: SR // 2] ** 2).mean()) * (0.5 + 0.5 * min(1, k / 3))  # from far away, then as it is
        b = int(k * every * SR)
        s = s[: len(ten) - b]
        ten[b : b + len(s)] += s
    return crickets, level(ten), found


def write(path, x, quality):
    x = x if x.ndim == 2 else x[:, None]
    with tempfile.TemporaryDirectory() as d:
        w = wave.open(f"{d}/a.wav", "wb")
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).round().astype("<i2").tobytes())
        w.close()
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{d}/a.wav", "-c:a", "libmp3lame", "-q:a", str(quality), "-map_metadata", "-1", str(path)], check=True)


def main():
    folder = pathlib.Path(sys.argv[1]).resolve()
    how, _ = TAKES["pen"]
    TAKES["pen"] = (how, [P(524948, a, b, low=260, dull=-2, into=0.008, out=0.04) for a, b in strokes(folder, 524948, 8, 260)])
    gap = np.zeros(int(0.08 * SR))  # browsers disagree by some hundredths about where an MP3 begins: nothing next to it may be heard
    tape, at, where = [gap], len(gap), {}
    for name, (how, takes) in TAKES.items():
        where[name] = []
        for t in takes:
            x = take(folder, t, **how)
            where[name].append((at / SR, len(x) / SR, how.get("hit")))
            tape += [x, gap]
            at += len(x) + len(gap)
    # what goes round is laid down with a piece of itself before and after it, for the same reason
    felt, over = marker(folder), int(0.06 * SR)
    tape += [felt[-over:], felt, felt[:over], gap]
    where["felt"] = [((at + over) / SR, len(felt) / SR, None)]
    crickets, ten, found = night(folder)
    pause = np.zeros((len(gap), 2))
    dark = np.concatenate([crickets[-over:], crickets, crickets[:over], pause, np.repeat(ten[:, None], 2, 1), pause])
    out = ROOT / "src/assets/sound"
    write(out / "book.mp3", np.concatenate(tape), 5)
    write(out / "night.mp3", dark, 6)
    names = " | ".join(f'"{n}"' for n in where)
    row = lambda t: "[" + ", ".join(f"{v:.3f}".rstrip("0").rstrip(".") for v in t if v is not None) + "]"
    lines = [
        "// Written by scripts/sounds.py together with the two files of sound. Don't change it by hand.",
        f"export type Name = {names};",
        "/** Where each take begins in book.mp3, how long it is and, where it matters, when in it the thing happens. In seconds. */",
        "export const TAKES: Record<Name, [at: number, long: number, hit?: number][]> = {",
        *(f"  {n}: [{', '.join(map(row, ts))}]," for n, ts in where.items()),
        "};",
        "/** night.mp3: crickets, which go round and round, and a clock that strikes ten. */",
        f"export const NIGHT = {{ crickets: {row((over / SR, len(crickets) / SR))}, ten: {row(((len(crickets) + 2 * over + len(gap)) / SR, len(ten) / SR))} }};",
    ]
    (ROOT / "src/takes.ts").write_text("\n".join(lines) + "\n")
    for n, ts in where.items(): print(f"{n:8s}", " ".join(row(t) for t in ts))
    print("the clock struck at", [round(float(t), 2) for t in found], " tape", round(sum(map(len, tape)) / SR, 1), "s")


if __name__ == "__main__":
    main()
