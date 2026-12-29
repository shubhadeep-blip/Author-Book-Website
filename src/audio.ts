// ─── The sounds of the site ─────────────────────────────────────────────────
// What can be heard is what can be seen: paper, boards, a wooden shelf, a felt pen, a lamp on its
// chain, a clock. Words, prices, links and form fields are silent. Every sound is a recording of the
// real thing, given to the public domain (listed in docs/PRD.md) and cut by `scripts/sounds.py`,
// which also writes `takes.ts`: where each one lies in the file, and when in it the thing happens.
//
// Nothing is fetched, and nothing heard, before a visitor turns sound on. What a hand does is close
// to the ear; what only passes as the page is scrolled is half as loud, and never piles up.
import book from "./assets/sound/book.mp3";
import dark from "./assets/sound/night.mp3";
import { NIGHT, TAKES, type Name } from "./takes";

/** How loud each is. In the file they are all equally loud to the ear, so these can be compared. */
const LEVEL: Record<Name, number> = {
  // a book in the hand
  open: 0.62, close: 0.62, page: 0.56, lift: 0.36, pull: 0.46, tuck: 0.48, laid: 0.58, taken: 0.4,
  // the shelf, and what the page brings by
  shelf: 0.34, gather: 0.34, sort: 0.42, poster: 0.26, gloss: 0.24, wheel: 0.2, box: 0.4,
  // things on the desk
  on: 0.5, off: 0.5, chain: 0.3, cap: 0.34, uncap: 0.34, felt: 0.3, pen: 0.2, tick: 0.26, sheet: 0.22, post: 0.44, stamp: 0.5, radio: 0.3,
};
/** The night outside the window is on the edge of hearing, and the clock is in another room. */
const CRICKETS = 0.13, CLOCK = 0.34;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

let ctx: AudioContext | null = null, out: GainNode | null = null, tape: AudioBuffer | null = null, loading: Promise<void> | null = null;
const last = new Map<Name, number>();

/** A small room around it all, so that every sound comes from the same place. */
function room(ctx: AudioContext): GainNode {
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
const fetched = (c: AudioContext, url: string) => fetch(url).then((r) => r.arrayBuffer()).then((b) => c.decodeAudioData(b));
/** Fetches the recordings, once. A visitor who can't have them hears nothing, and misses nothing else. */
function prepare() {
  try {
    if (!ctx) {
      // like the clicks of a phone's own keys: over somebody's music, not instead of it, and silent when the phone is
      const session = (navigator as { audioSession?: { type: string } }).audioSession;
      if (session) session.type = "ambient";
      ctx = new AudioContext();
      out = room(ctx);
    }
    const c = ctx;
    loading ??= fetched(c, book).then((b) => { tape = b; }).catch(() => { loading = null; });
    return loading;
  } catch { return null; }
}

// ── when it may be heard ──
let on = false;
/** A browser lets sound begin only with a press, and a phone takes it away for a call. */
const wake = () => { if (on && ctx && ctx.state !== "running" && !document.hidden) void ctx.resume().catch(() => {}); };
for (const press of ["pointerdown", "pointerup", "click", "keydown"]) window.addEventListener(press, wake, { capture: true, passive: true });
document.addEventListener("visibilitychange", () => { if (document.hidden) void ctx?.suspend().catch(() => {}); else wake(); });
/** Turned off it fades, in the middle of a sound too. */
const turn = (to: number) => { if (ctx && out) { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(to, ctx.currentTime, 0.025); } };

interface How {
  wait?: number; // seconds until it begins
  from?: number; // taken up in the middle
  long?: number; // and left again after this long
  soft?: number; // a share of its loudness
  pitch?: number;
  pan?: [number, number]; // from one side to the other
}
let begun = -1e9; // when the last one was asked for
function play(name: Name, how: How = {}) {
  if (!on || !ctx || !out || !tape || document.hidden) return;
  const asked = (begun = performance.now());
  if (ctx.state === "running") return begin(name, how);
  // the press that brought it may just now have let sound begin. If not, it is dropped: kept back, they would all go off together later
  void ctx.resume().then(() => { if (performance.now() - asked < 180) begin(name, how); }).catch(() => {});
}
function begin(name: Name, { wait = 0, from = 0, long, soft = 1, pitch = 1, pan = [0, 0] }: How) {
  if (!ctx || !out || !tape) return;
  const takes = TAKES[name];
  let i = Math.floor(Math.random() * takes.length);
  if (i === last.get(name)) i = (i + 1) % takes.length; // no take is heard twice running, nor twice quite the same
  last.set(name, i);
  const [at, all] = takes[i], t = ctx.currentTime + wait, src = ctx.createBufferSource(), gain = ctx.createGain(), side = ctx.createStereoPanner();
  const level = LEVEL[name] * soft * rnd(0.86, 1), rate = pitch * rnd(0.97, 1.03), end = t + (long ?? all - from) / rate;
  src.buffer = tape;
  src.playbackRate.value = rate;
  gain.gain.setValueAtTime(from ? 0 : level, t);
  if (from) gain.gain.linearRampToValueAtTime(level, t + 0.004); // no tick
  if (long !== undefined) { gain.gain.setValueAtTime(level, Math.max(t + 0.004, end - 0.03)); gain.gain.linearRampToValueAtTime(0, end); }
  side.pan.setValueAtTime(pan[0], t);
  side.pan.linearRampToValueAtTime(pan[1], end);
  src.connect(gain).connect(side).connect(out);
  src.onended = () => side.disconnect();
  src.start(t, at + from, long ?? all - from);
}
/** The small ones, a sheet of paper or a tick: whatever else is heard in the same moment has the word. */
function meanwhile(name: Name, how?: How) {
  if (!on) return;
  const asked = performance.now();
  window.setTimeout(() => { if (begun < asked - 60) play(name, how); }, 45);
}
/** What passes as the page is scrolled: one at a time, and nothing while a link carries the page past it. */
let passed = -1e9, hushed = -1e9;
function passing(name: Name, how?: How) {
  const now = performance.now();
  if (!on || now < hushed || now - passed < 160) return false;
  passed = now;
  play(name, how);
  return true;
}

// ── a felt pen on paper: heard for as long as it moves, and as fast as it does ──
let felt: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
function mark(speed: number) {
  if (!on || !ctx || !out || !tape || ctx.state !== "running") return;
  const t = ctx.currentTime;
  if (!felt) {
    const [at, long] = TAKES.felt[0], src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = tape;
    src.loop = true;
    src.loopStart = at;
    src.loopEnd = at + long;
    gain.gain.value = 0;
    src.connect(gain).connect(out);
    src.start(t, at + Math.random() * long * 0.9);
    felt = { src, gain };
  }
  const k = Math.min(1, speed);
  felt.src.playbackRate.setTargetAtTime(0.9 + 0.22 * k, t, 0.05);
  felt.gain.gain.cancelScheduledValues(t);
  felt.gain.gain.setTargetAtTime(LEVEL.felt * Math.sqrt(k), t, 0.02);
  felt.gain.gain.setTargetAtTime(0, t + 0.07, 0.03); // held still, it says nothing
}
function unmark() {
  if (!felt || !ctx) return;
  const { src, gain } = felt, t = ctx.currentTime;
  felt = null;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setTargetAtTime(0, t, 0.02);
  src.stop(t + 0.15);
}

// ── the night outside the window, and a clock that strikes ten ──
let far: AudioBuffer | null = null, coming: Promise<void> | null = null;
let air: { src: AudioBufferSourceNode; gain: GainNode } | null = null, near = 0;
const outside = () => {
  if (!on || !prepare() || !ctx) return null;
  const c = ctx;
  return (coming ??= fetched(c, dark).then((b) => { far = b; }).catch(() => { coming = null; }));
};
/** Brings the night as near as it is wanted, or lets it go. */
function breathe() {
  if (!on || near <= 0) {
    if (!air || !ctx) return;
    const { src, gain } = air, t = ctx.currentTime;
    air = null;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0, t, 0.35);
    src.stop(t + 2);
    return;
  }
  if (!far) { void outside()?.then(() => { if (far && near > 0) breathe(); }); return; }
  if (!ctx || !out) return;
  if (!air) {
    const [at, long] = NIGHT.crickets, src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = far;
    src.loop = true;
    src.loopStart = at;
    src.loopEnd = at + long;
    gain.gain.value = 0;
    src.connect(gain).connect(out);
    src.start(0, at + Math.random() * long * 0.8);
    air = { src, gain };
  }
  air.gain.gain.setTargetAtTime(CRICKETS * near, ctx.currentTime, 0.5);
}

let slid = 0, yearly = 0, nightly = 0;
export const sound = {
  get on() { return on; },
  set on(v: boolean) {
    if (on === v) return;
    on = v;
    turn(v ? 1 : 0);
    if (v) (window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 200)))(() => { void prepare()?.then(() => outside()); });
    else unmark();
    breathe();
  },
  /** Turned on by hand: a page is turned, to show what there is to hear. */
  greet: () => { const asked = performance.now(); void prepare()?.then(() => { if (performance.now() - asked < 4000) play("page", { pan: [0.45, -0.45] }); }); },
  /** A link carries the page along for `s` seconds: nothing it passes on the way is heard. */
  hush: (s: number) => { hushed = performance.now() + s * 1000; },

  // ── a book in the hand ──
  /** A leaf turned forward (1), from right to left, or back (-1). It lies down as the one in `Book.tsx` does. */
  page: (dir: number) => play("page", { pan: [0.45 * dir, -0.45 * dir] }),
  open: (still = false) => play("open", still ? { from: 0.9 } : { wait: 0.1, pan: [0.3, -0.25] }), // the book travels first
  close: () => play("close", { pan: [-0.3, 0.08] }),
  lift: () => play("lift"),
  /** Taken from among the others, or from the shelf, to be looked at; and put back among them. */
  pull: () => play("pull", { pan: [0, 0.1] }),
  tuck: () => play("tuck"),
  /** Put down. `heavy`, 0 to 1: a thick book lands lower and harder than a thin one. */
  laid: (heavy = 0.5, soft = 1, wait = 0) => play("laid", { pitch: 1.14 - 0.26 * heavy, soft: soft * (0.8 + 0.3 * heavy), wait }),
  taken: () => play("taken"),
  /** Several at once, one after the other, and then the box they come in. */
  boxed: (books: number[]) => {
    books.forEach((heavy, i) => sound.laid(heavy, 0.9, i * 0.19));
    play("box", { wait: books.length * 0.19 + 0.12 });
  },

  // ── the shelf ──
  /** The row moved along. Fast ones run together, so not every book is heard. */
  shelf: (dir: number, soft = 1) => { const now = performance.now(); if (now - slid < 90) return; slid = now; play("shelf", { soft, pan: [0.35 * dir, -0.2 * dir] }); },
  /** All of them put in another order. */
  sort: () => play("sort", { pan: [-0.4, 0.4] }),

  // ── what the scroll brings by ──
  /** One poster gives way to the next (1) or the one before (-1). */
  poster: (dir: number) => passing("poster", { pitch: dir > 0 ? 1 : 0.95 }),
  /** The books come together on the shelf. */
  gather: () => passing("gather", { pan: [-0.35, 0.35] }),
  /** A page of the magazine. */
  gloss: (dir: number) => passing("gloss", { pitch: dir > 0 ? 1 : 0.94, pan: [0.15, -0.15] }),
  /** The book on its own page shows another side. */
  handled: () => passing("lift", { soft: 0.6 }),
  /** The cover of the signed one falls open, or shut. */
  board: (open: boolean) => passing(open ? "open" : "close", { from: open ? 0.55 : 0.35, soft: 0.5 }),
  /** The three covers of the set are spread out. */
  fan: () => { if (passing("shelf", { soft: 0.7, pan: [0, -0.4] })) play("shelf", { soft: 0.7, wait: 0.13, pan: [0, 0.4] }); },
  /** Another year on the counter, and its books come round. Run past quickly, only the one it stops at. */
  year: (books: number, dir: number) => {
    window.clearTimeout(yearly);
    yearly = window.setTimeout(() => {
      if (!passing("wheel")) return;
      for (let i = 0; i < Math.min(2, books); i++) play("shelf", { soft: 0.6, wait: 0.07 + 0.09 * i, pan: [0.3 * dir, -0.1 * dir] });
    }, 70);
  },
  /** How near the night outside is, 0 to 1. */
  night: (to: number) => {
    if (to === near || (to > 0 && to < 1 && Math.abs(to - near) < 0.02)) return;
    near = to;
    window.clearTimeout(nightly);
    const past = hushed - performance.now(); // a link may only be passing by: it is heard if that is where the page comes to rest
    if (to > 0 && !air && past > 0) nightly = window.setTimeout(breathe, past);
    else breathe();
  },
  /** Ten o'clock, as the light goes down. */
  strike: () => {
    void outside()?.then(() => {
      if (!on || !ctx || !out || !far || ctx.state !== "running") return;
      const [at, long] = NIGHT.ten, src = ctx.createBufferSource(), gain = ctx.createGain(), t = ctx.currentTime;
      src.buffer = far;
      gain.gain.value = CLOCK;
      src.connect(gain).connect(out);
      src.start(t, at, long);
    });
  },

  // ── things on the desk ──
  /** The lamp's string, which turns it on or off. `drawn`: it is already in the hand, so only the switch is still to be heard. */
  string: (lit: boolean, drawn = false) => play(lit ? "on" : "off", { ...(drawn && { from: TAKES.on[0][2]! - 0.03, long: 0.13 }), pitch: lit ? 1.03 : 0.95, pan: [0.25, 0.25] }),
  /** It is taken hold of; and let go, when the switch springs back. */
  chain: () => play("chain", { pan: [0.25, 0.25] }),
  slack: () => play("off", { from: 0.27, pan: [0.25, 0.25] }),
  /** The highlighter is picked up (its cap comes off) or put away. */
  cap: (off: boolean) => play(off ? "uncap" : "cap", { pan: [0.15, 0.15] }),
  mark, unmark,
  /** A letter written by hand on the page. */
  pen: () => { const now = performance.now(); if (now - slid < 70) return; slid = now; play("pen", { pitch: rnd(0.94, 1.06) }); },
  /** Several words at once: a form fills itself in. */
  written: () => { for (let i = 0; i < 4; i++) play("pen", { wait: i * 0.1 + rnd(0, 0.03), pitch: rnd(0.92, 1.06) }); },
  /** A choice ticked with a pencil. */
  tick: () => meanwhile("tick"),
  /** A sheet of paper laid over the page: the menu, the search, a form. */
  sheet: (down: boolean) => meanwhile("sheet", { pitch: down ? 1 : 1.08, soft: down ? 1 : 0.8 }),
  /** A letter dropped into the box. */
  post: () => play("post"),
  /** The books that were ordered are packed. */
  packed: () => play("box", { wait: 0.15 }),
  /** The reader's card gets its date, `s` seconds from now. */
  stamp: (s: number) => play("stamp", { wait: s - TAKES.stamp[0][2]! }),
  /** Another station. */
  radio: (dir: number) => play("radio", { pan: [-0.2 * dir, 0.2 * dir] }),
};
