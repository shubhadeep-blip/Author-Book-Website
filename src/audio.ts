// ─── The sounds of a book, and of a lamp ────────────────────────────────────
// Recordings of the real things, all given to the public domain (listed in docs/PRD.md):
// pages turned, a book opened, shut, slid along a shelf and put down, and a lamp switched by its
// pull chain. They lie one after another in a single small file, which is fetched only once a
// visitor turns sound on. No take is heard twice running, nor twice quite the same.
import book from "./assets/sound/book.mp3";

type Name = "page" | "on" | "off" | "open" | "close" | "laid" | "shelf" | "lift";
/** Where each take lies in the file: from which second, and for how long. */
const TAKES: Record<Name, [number, number][]> = {
  page: [[0.1, 1.15], [1.35, 0.77], [2.22, 0.78], [3.1, 0.82], [4.02, 0.77]],
  on: [[4.89, 0.72], [5.71, 0.72]],
  off: [[6.53, 0.72], [7.35, 0.72]],
  open: [[8.17, 1.7], [9.97, 1.7]], // the board lies down 0.95 s in, as it does in Book.tsx
  close: [[11.77, 1.45], [13.32, 1.45]], // and claps shut 0.92 s in
  laid: [[14.87, 0.75]],
  shelf: [[15.72, 0.34], [16.16, 0.34], [16.6, 0.34]],
  lift: [[17.04, 0.28]],
};
/** How loud each is: a page is close to the ear, a shelf across the room. */
const LEVEL: Record<Name, number> = { page: 0.62, on: 0.6, off: 0.6, open: 0.62, close: 0.6, laid: 0.7, shelf: 0.3, lift: 0.26 };
/** Pitch: a switch gives a little higher as it goes on than as it goes off. */
const PITCH: Partial<Record<Name, number>> = { on: 1.05, off: 0.94 };
/** In both takes of the lamp the switch gives this far in, after the chain has been drawn. */
const CLICK = 0.15;

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
let ctx: AudioContext | null = null, out: AudioNode | null = null, tape: AudioBuffer | null = null, loading: Promise<void> | null = null;
const last = new Map<Name, number>();

/** A small room around it all, so that every sound comes from the same place. */
function room(ctx: AudioContext): AudioNode {
  const into = ctx.createGain(), wall = ctx.createConvolver(), wet = ctx.createGain();
  const n = Math.round(ctx.sampleRate * 0.28), tail = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ear = 0; ear < 2; ear++) {
    const d = tail.getChannelData(ear);
    for (let i = 0, soft = 0; i < n; i++) { soft += (Math.random() * 2 - 1 - soft) * (0.5 - 0.4 * (i / n)); d[i] = soft * Math.exp((-6.4 * i) / n) * Math.min(1, i / 300); }
  }
  wall.buffer = tail;
  wet.gain.value = 0.1;
  into.connect(ctx.destination);
  into.connect(wall).connect(wet).connect(ctx.destination);
  return into;
}
/** Fetches the recordings, once. A visitor who can't have them hears nothing, and misses nothing else. */
function prepare() {
  try {
    ctx ??= new AudioContext();
    const c = ctx;
    out ??= room(c);
    loading ??= fetch(book).then((r) => r.arrayBuffer()).then((b) => c.decodeAudioData(b)).then((b) => { tape = b; }).catch(() => { loading = null; });
    return loading;
  } catch { return null; }
}

let on = false;
interface How { wait?: number; from?: number; pan?: [number, number] }
function play(name: Name, { wait = 0, from = 0, pan = [0, 0] }: How = {}) {
  if (!on || !ctx || !out || !tape) return;
  if (ctx.state === "suspended") void ctx.resume();
  const takes = TAKES[name];
  let i = Math.floor(Math.random() * takes.length);
  if (i === last.get(name)) i = (i + 1) % takes.length;
  last.set(name, i);
  const [at, long] = takes[i], t = ctx.currentTime + wait, src = ctx.createBufferSource(), gain = ctx.createGain(), side = ctx.createStereoPanner();
  src.buffer = tape;
  src.playbackRate.value = (PITCH[name] ?? 1) * rnd(0.97, 1.03);
  gain.gain.value = LEVEL[name] * rnd(0.86, 1);
  if (from) { gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(LEVEL[name], t + 0.004); } // taken up in the middle: no tick
  side.pan.setValueAtTime(pan[0], t);
  side.pan.linearRampToValueAtTime(pan[1], t + long * 0.8);
  src.connect(gain).connect(side).connect(out);
  src.start(t, at + from, long - from);
}

let slid = 0;
export const sound = {
  get on() { return on; },
  set on(v: boolean) { if (on !== v) { on = v; if (v) (window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 200)))(() => void prepare()); } },
  /** Turned on by hand: a page is turned, to show what there is to hear. */
  greet: () => { void prepare()?.then(() => play("page", { pan: [0.45, -0.45] })); },
  /** A page turned forward (1), from right to left, or back (-1). */
  page: (dir: number) => play("page", { pan: [0.45 * dir, -0.45 * dir] }),
  open: () => play("open", { wait: 0.12, pan: [0.3, -0.25] }), // the book travels first
  close: () => play("close", { pan: [-0.3, 0.08] }),
  /** The row moved along. Fast ones run together, so not every book is heard. */
  shelf: (dir: number) => { const now = performance.now(); if (now - slid < 90) return; slid = now; play("shelf", { pan: [0.35 * dir, -0.2 * dir] }); },
  lift: () => play("lift"),
  laid: () => play("laid"),
  /** The lamp's string, which turns it on or off. `drawn`: it is already in the hand, so only the switch is still to be heard. */
  string: (lit: boolean, drawn = false) => play(lit ? "on" : "off", { from: drawn ? CLICK - 0.03 : 0, pan: [0.25, 0.25] }),
};
