// ─── The sound of paper ─────────────────────────────────────────────────────
// No recordings: every sound is built from what makes it in a real book. Paper is air moved
// by a sheet, plus hundreds of tiny snaps as it flexes; a board is a low knock and the slap
// around it. Each is made in four takes that differ, and never played twice the same way.
// Nothing sounds until the visitor turns sound on.

type Take = [Float32Array, Float32Array]; // left and right
const TAU = Math.PI * 2;
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
/** 0 at `a`, 1 at `m`, 0 at `b`, rounded; `k` sharpens it. */
const hump = (t: number, a: number, m: number, b: number, k = 1) =>
  (t <= a || t >= b ? 0 : Math.sin((t < m ? (t - a) / (m - a) : (b - t) / (b - m)) * (Math.PI / 2)) ** (2 * k));

/** Noise through a resonant filter whose pitch, width and loudness follow curves of time (seconds). */
function air(out: Float32Array, sr: number, hz: (t: number) => number, q: number, loud: (t: number) => number) {
  let low = 0, band = 0, pink = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr, g = loud(t), white = Math.random() * 2 - 1;
    pink += (white - pink) * 0.42; // softer than white, as air is
    const f = 2 * Math.sin((Math.PI * Math.min(hz(t), sr / 7)) / sr);
    low += f * band;
    band += f * (pink - low - band / q);
    out[i] += band * g;
  }
}
/** Paper flexing: short dry snaps, `rate(t)` of them a second, each a bright click that rings for a millisecond or two. */
function crackle(out: Float32Array, sr: number, rate: (t: number) => number, loud: (t: number) => number, lo = 1800, hi = 6200) {
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    if (Math.random() > rate(t) / sr) continue;
    const f = lo * (hi / lo) ** Math.random(), life = rnd(0.0006, 0.0032), a = loud(t) * rnd(0.15, 1) ** 2.2, n = Math.min(out.length - i, Math.round(life * 6 * sr));
    for (let j = 0; j < n; j++) out[i + j] += a * Math.exp(-j / (life * sr)) * Math.sin((TAU * f * j) / sr) * (0.6 + 0.4 * Math.random());
  }
}
/** Something with weight coming to rest at `at`: a knock that drops in pitch, and the slap around it. */
function knock(out: Float32Array, sr: number, at: number, hz: number, life: number, body: number, slap: number, bright = 0.3) {
  const i0 = Math.round(at * sr);
  let phase = 0, dull = 0;
  for (let j = 0; j < sr * life * 7 && i0 + j < out.length; j++) {
    const t = j / sr, rise = Math.min(1, t / 0.0022);
    phase += (TAU * hz * (1 + 0.7 * Math.exp(-t / 0.012))) / sr;
    dull += (Math.random() * 2 - 1 - dull) * bright;
    out[i0 + j] += rise * (body * Math.exp(-t / life) * (Math.sin(phase) + 0.35 * Math.sin(phase * 2.32)) + slap * dull * Math.exp(-t / (life * 0.34)));
  }
}
const mono = (sr: number, seconds: number) => new Float32Array(Math.ceil(sr * seconds));
/** Lays a mono layer across the two ears; `where` runs from -1 (left) to 1 (right). */
function lay(take: Take, layer: Float32Array, sr: number, gain: number, where: (t: number) => number) {
  for (let i = 0; i < layer.length && i < take[0].length; i++) {
    const a = ((where(i / sr) + 1) * Math.PI) / 4, v = layer[i] * gain;
    take[0][i] += v * Math.cos(a);
    take[1][i] += v * Math.sin(a);
  }
}
const blank = (sr: number, seconds: number): Take => [mono(sr, seconds), mono(sr, seconds)];

/** The recipes. Lengths match the movements in Book.tsx: a page takes 0.95 s, a cover 1.15 s. */
const MAKE = {
  /** A fingertip lifts the corner, the sheet swings over, and is laid down. From right to left; `page(-1)` swaps the ears. */
  page(sr: number): Take {
    const out = blank(sr, 1.15), peak = rnd(0.36, 0.43), end = rnd(0.71, 0.77), over = (t: number) => 0.55 - 1.1 * Math.min(1, t / end);
    const lift = mono(sr, 1.15), sheet = mono(sr, 1.15), flex = mono(sr, 1.15), rest = mono(sr, 1.15);
    air(lift, sr, () => rnd(3000, 3400), 1.1, (t) => hump(t, 0, 0.035, 0.13));
    air(sheet, sr, (t) => 480 + 1500 * hump(t, 0.05, peak, 0.86), 0.8, (t) => hump(t, 0.06, peak, end + 0.06, 1.3) * (0.86 + 0.14 * Math.sin(t * 61 + Math.sin(t * 23) * 3)));
    crackle(flex, sr, (t) => (t < end ? 60 : 0) + 620 * hump(t, 0.02, 0.16, 0.5) + 260 * hump(t, 0.4, end - 0.04, end + 0.1), (t) => 0.5 + 0.5 * hump(t, 0, 0.18, 0.6));
    knock(rest, sr, end, rnd(150, 175), 0.028, 0.5, 0.75, 0.24);
    air(rest, sr, () => 1100, 0.7, (t) => 0.55 * hump(t, end - 0.03, end + 0.02, end + 0.2));
    lay(out, lift, sr, 0.42, () => 0.55);
    lay(out, sheet, sr, 0.95, over);
    lay(out, flex, sr, 0.15, over);
    lay(out, rest, sr, 0.42, () => -0.5);
    return out;
  },
  /** The joint gives, the board swings over, and lies down on the table; the first leaves follow it. */
  open(sr: number): Take {
    const out = blank(sr, 1.7), down = rnd(0.94, 1.0), hinge = mono(sr, 1.7), swing = mono(sr, 1.7), board = mono(sr, 1.7), leaves = mono(sr, 1.7);
    crackle(hinge, sr, (t) => 230 * hump(t, 0.04, 0.22, 0.62), (t) => hump(t, 0, 0.25, 0.7), 420, 1500);
    air(swing, sr, (t) => 260 + 620 * hump(t, 0.1, 0.62, 1.1), 0.75, (t) => hump(t, 0.12, 0.64, down + 0.04, 1.2));
    knock(board, sr, down, rnd(86, 98), 0.075, 1, 0.8, 0.12);
    knock(board, sr, down + 0.032, 210, 0.03, 0.22, 0.2, 0.2);
    air(leaves, sr, (t) => 1700 - 500 * t, 0.8, (t) => hump(t, down - 0.06, down + 0.1, down + 0.5, 1.2));
    crackle(leaves, sr, (t) => 260 * hump(t, down - 0.05, down + 0.08, down + 0.42), () => 0.22);
    lay(out, hinge, sr, 0.17, () => 0.1);
    lay(out, swing, sr, 0.62, (t) => 0.35 - 0.8 * Math.min(1, t / down));
    lay(out, board, sr, 0.62, () => -0.25);
    lay(out, leaves, sr, 0.42, () => 0.1);
    return out;
  },
  /** The leaves run together, then the board claps shut on them. */
  close(sr: number): Take {
    const out = blank(sr, 1.6), shut = rnd(0.9, 0.96), run = mono(sr, 1.6), swing = mono(sr, 1.6), clap = mono(sr, 1.6);
    air(run, sr, () => 1500, 0.8, (t) => hump(t, 0.02, 0.34, 0.8) * (0.55 + 0.45 * Math.sin(t * (95 + 60 * t)) ** 2));
    crackle(run, sr, (t) => 320 * hump(t, 0, 0.3, 0.75), () => 0.2);
    air(swing, sr, (t) => 300 + 700 * hump(t, 0.2, 0.7, 1.1), 0.75, (t) => hump(t, 0.2, 0.74, shut + 0.02, 1.4));
    knock(clap, sr, shut, rnd(104, 118), 0.062, 1, 1.15, 0.2);
    air(clap, sr, () => 900, 0.7, (t) => 0.7 * hump(t, shut - 0.01, shut + 0.025, shut + 0.24)); // the air pressed out of it
    lay(out, run, sr, 0.5, (t) => -0.3 + 0.5 * t);
    lay(out, swing, sr, 0.5, (t) => -0.45 + 0.6 * Math.min(1, t / shut));
    lay(out, clap, sr, 0.58, () => 0.06);
    return out;
  },
  /** One book drawn along a wooden shelf. */
  shelf(sr: number): Take {
    const out = blank(sr, 0.6), slide = mono(sr, 0.6), stop = mono(sr, 0.6), at = rnd(0.2, 0.26);
    air(slide, sr, (t) => 520 + 380 * hump(t, 0, 0.12, 0.3), 0.9, (t) => hump(t, 0, 0.1, at + 0.04) * rnd(0.7, 1));
    crackle(slide, sr, (t) => 200 * hump(t, 0, 0.1, at), () => 0.18, 700, 2400);
    knock(stop, sr, at, rnd(190, 230), 0.026, 0.8, 0.5, 0.16);
    lay(out, slide, sr, 0.5, (t) => 0.35 - 1.4 * t);
    lay(out, stop, sr, 0.3, () => 0);
    return out;
  },
  /** Fingers closing on a cover. */
  lift(sr: number): Take {
    const out = blank(sr, 0.36), grip = mono(sr, 0.36);
    air(grip, sr, () => 1300, 0.8, (t) => hump(t, 0, 0.05, 0.24));
    knock(grip, sr, 0.012, 240, 0.014, 0.35, 0.3, 0.2);
    lay(out, grip, sr, 0.36, () => 0);
    return out;
  },
  /** A book laid on the pile. */
  laid(sr: number): Take {
    const out = blank(sr, 0.8), fall = mono(sr, 0.8);
    air(fall, sr, (t) => 500 + 900 * t, 0.8, (t) => 0.5 * hump(t, 0, 0.12, 0.2));
    knock(fall, sr, 0.17, rnd(98, 110), 0.06, 1, 0.8, 0.14);
    air(fall, sr, () => 800, 0.7, (t) => 0.5 * hump(t, 0.16, 0.2, 0.42));
    lay(out, fall, sr, 0.55, () => 0);
    return out;
  },
  /** The string of the lamp: its beads run out of the shade, the switch gives, and it springs back. */
  string(sr: number): Take {
    const out = blank(sr, 0.62), beads = mono(sr, 0.62), click = mono(sr, 0.62), at = rnd(0.12, 0.14), back = at + rnd(0.13, 0.16);
    crackle(beads, sr, (t) => 210 * hump(t, 0, 0.05, at) + 130 * hump(t, at + 0.05, back, back + 0.12), () => 0.4, 2600, 7200);
    knock(click, sr, at, rnd(900, 1050), 0.006, 0.75, 1, 0.7);
    knock(click, sr, at + 0.006, rnd(300, 340), 0.016, 0.6, 0.3, 0.3); // the lamp itself, on its table
    knock(click, sr, back, rnd(1500, 1700), 0.004, 0.22, 0.3, 0.7);
    lay(out, beads, sr, 0.3, () => 0.3);
    lay(out, click, sr, 0.6, () => 0.24);
    return out;
  },
};
type Name = keyof typeof MAKE;
/** How loud each is at its loudest: a page is close to the ear, a shelf across the room. */
const LEVEL: Record<Name, number> = { page: 0.3, open: 0.42, close: 0.46, shelf: 0.17, lift: 0.12, laid: 0.36, string: 0.24 };
const TAKES = 4;

let ctx: AudioContext | null = null, out: AudioNode | null = null;
const takes = new Map<Name, AudioBuffer[]>(), last = new Map<Name, number>();

/** Everything goes through one warm, slightly damped little room. */
function room(ctx: BaseAudioContext): AudioNode {
  const into = ctx.createGain(), warm = ctx.createBiquadFilter(), wet = ctx.createGain(), wall = ctx.createConvolver(), hold = ctx.createDynamicsCompressor();
  warm.type = "lowpass"; warm.frequency.value = 8200; warm.Q.value = 0.4;
  const n = Math.round(ctx.sampleRate * 0.34), tail = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ear = 0; ear < 2; ear++) {
    const d = tail.getChannelData(ear);
    for (let i = 0, soft = 0; i < n; i++) { soft += (Math.random() * 2 - 1 - soft) * (0.5 - 0.4 * (i / n)); d[i] = soft * Math.exp((-6.4 * i) / n) * Math.min(1, i / 300); }
  }
  wall.buffer = tail;
  wet.gain.value = 0.2;
  hold.threshold.value = -14; hold.ratio.value = 3; hold.attack.value = 0.004; hold.release.value = 0.16;
  into.connect(warm);
  warm.connect(hold);
  warm.connect(wall).connect(wet).connect(hold);
  hold.connect(ctx.destination);
  return into;
}
const RATE = 44100;
/** One take, brought to its own level. */
function record(name: Name): AudioBuffer {
  const take = MAKE[name](RATE), buffer = new AudioBuffer({ numberOfChannels: 2, length: take[0].length, sampleRate: RATE });
  let top = 1e-6;
  for (const ear of take) for (const v of ear) top = Math.max(top, Math.abs(v));
  take.forEach((ear, i) => {
    const d = buffer.getChannelData(i), n = ear.length, fade = Math.round(RATE * 0.03);
    for (let j = 0; j < n; j++) d[j] = (ear[j] / top) * LEVEL[name] * Math.min(1, (n - j) / fade);
  });
  return buffer;
}
/** Makes them one at a time while nothing else is going on, so that the first page is not held up by its own sound. */
let making = false;
function prepare() {
  if (making) return;
  making = true;
  const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 60));
  const next = () => {
    const name = (Object.keys(MAKE) as Name[]).sort((a, b) => (takes.get(a)?.length ?? 0) - (takes.get(b)?.length ?? 0))[0];
    const has = takes.get(name) ?? [];
    if (has.length >= TAKES || !on) { making = false; return; }
    takes.set(name, [...has, record(name)]);
    idle(next);
  };
  idle(next);
}
let on = false;
function play(name: Name, { mirror = false, wait = 0 } = {}) {
  if (!on) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    out ??= room(ctx);
    const has = takes.get(name) ?? [record(name)];
    takes.set(name, has);
    let i = Math.floor(Math.random() * has.length);
    if (i === last.get(name)) i = (i + 1) % has.length;
    last.set(name, i);
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = has[i];
    src.playbackRate.value = rnd(0.95, 1.05);
    gain.gain.value = rnd(0.84, 1);
    if (mirror) {
      const split = ctx.createChannelSplitter(2), join = ctx.createChannelMerger(2);
      src.connect(split);
      split.connect(join, 0, 1);
      split.connect(join, 1, 0);
      join.connect(gain);
    } else src.connect(gain);
    gain.connect(out);
    src.start(ctx.currentTime + wait);
  } catch { /* no sound here */ }
}

let slid = 0;
export const sound = {
  get on() { return on; },
  set on(v: boolean) { if (on !== v) { on = v; if (v) prepare(); } },
  /** A page turned forward (1) or back (-1). */
  page: (dir: number) => play("page", { mirror: dir < 0 }),
  open: () => play("open", { wait: 0.12 }), // the book travels first
  close: () => play("close"),
  /** The row moved along. Fast ones run together, so not every book is heard. */
  shelf: (dir: number) => { const now = performance.now(); if (now - slid < 90) return; slid = now; play("shelf", { mirror: dir < 0 }); },
  lift: () => play("lift"),
  laid: () => play("laid"),
  string: () => play("string"),
};
