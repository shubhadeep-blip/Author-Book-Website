// ─── Motion ─────────────────────────────────────────────────────────────────
// One choreography, shared by every book. The painted panels (DOM) and the
// books (3D) are both pure functions of the same smoothed scroll position,
// advanced once per frame, so they can never drift apart.
import * as THREE from "three";
import { FEATURED, bookBySlug } from "./site.config";
import { sound } from "./audio";
import { lit } from "./ink";
import { opening } from "./opening";
import { groundsNow, measureAgain, scrubAll } from "./scrub";
import { NATIVE, S, TOUCH, clamp01, lerp, winPx, type BookPageView, type HomeView } from "./stageState";

// ── easing ──
/** Smootherstep of v between a and b. */
export const smoother = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const smoothstep = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};
/** Frame-rate independent smoothing factor. */
export const follow = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** Critically damped follow: eases in as well as out. Mutates `o`. */
export interface Damped { v: number; vel: number }
export function damp(o: Damped, target: number, time: number, dt: number) {
  if (S.reduced) { o.v = target; o.vel = 0; return o.v; }
  const w = 2 / time;
  const x = w * dt;
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const c = o.v - target;
  const tmp = (o.vel + w * c) * dt;
  o.vel = (o.vel - w * tmp) * e;
  o.v = target + (c + tmp) * e;
  return o.v;
}

export const RATE = { scroll: 140, rotation: 11 }; // the books are all but locked to the page: Lenis has already smoothed it, and a second lag would slide them off their paintings

// ── home page rhythm ──
export const LAST = FEATURED.length - 1;
/** Screens of scroll given to each featured book. Under a finger, no more than an easy swipe carries past half of. */
export const SECTION = NATIVE ? 0.9 : 1.25;
/** Sections of scroll in which the last painting leaves and the shelf arrives. */
const HANDOVER = NATIVE ? 1.2 : 1.6;
/** Where the page can stop, in sections: at each poster, and at the shelf. */
export const STOPS = [...FEATURED.map((_, i) => i), LAST + HANDOVER + 0.04];
/** An even walk with soft ends: this is a long, quiet move, not a page turn. */
const gather = (u: number) => lerp(u, u * u * (3 - 2 * u), 0.7);
/** However the page is moved, the shelf takes at least this long to gather, in seconds. */
const GATHER_S = 0.7;
/** And no more than this many paintings pass in a second. */
const PANELS_S = 3.2;
/** The stage stays pinned for this many sections: every book, the shelf's arrival, and a rest. */
export const PINNED = LAST + HANDOVER + 0.05;

/** Books hold still around rest and glide in between: t in sections → panels travelled. */
export function travel(t: number): number {
  const i = Math.floor(t);
  const r = t - i;
  if (NATIVE) return i + lerp(r, smoothstep(r), 0.35); // a finger is followed from the start, and the browser brings it to rest
  return i + 0.2 * r + 0.8 * smoother(0.14, 0.895, r);
}

/** Where the page is, in sections → panels: the posters, then the shelf gathering as one more. */
const panels = (t: number) => (t <= LAST ? travel(t) : LAST + gather(Math.min(1, (t - LAST) / HANDOVER)));
/** A scene in several parts holds still around each and moves on in between: `r` of the way to the next → how far it has come. */
export const turned = (r: number) => smoother(0.16, 0.84, r);

// ── a book's own page ──
/** The side it shows as the page is scrolled: its front, then its back, then its spine. */
const sideAt = (p: number) => smoother(0.03, 0.42, p) + smoother(0.56, 0.86, p);
/** Where each side is at rest, as shares of that scroll. */
export const SIDES_AT = [0, 0.49, 0.94];

// ── poses ──
const quat = (x: number, y: number, z: number) =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));

export const Q_REST = quat(-0.489, 0.559, 0.209); // tilted, cover and spine showing
export const Q_ENTER = quat(-2.705, 0, Math.PI / 2); // rises spine first
export const Q_COVER = quat(0, 0, 0); // faces the reader
export const Q_SPINE = quat(0, Math.PI / 2, 0); // stands on the shelf
export const Q_VIEW_SPINE = quat(-0.3, 1.32, 0.12);
export const Q_VIEW_BACK = quat(-0.489, Math.PI - 0.559, 0.209); // the front view, mirrored

// Each featured book makes one slow turn about its own spine as it passes: the back while
// it is still below, the spine square to the reader halfway up, the cover at rest, then the
// page edges as it leaves.
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const _t = new THREE.Quaternion();
/** `rest`, turned about the book's own height, then tipped back and laid over on the screen. */
function tumble(rest: THREE.Quaternion, turn: number, tip: number, lay: number, out: THREE.Quaternion) {
  out.setFromAxisAngle(Z, lay).multiply(_t.setFromAxisAngle(X, tip)).multiply(rest).multiply(_t.setFromAxisAngle(Y, turn));
}

/**
 * Rotation and extra lift (in panels) for a book whose panel is `d` panels
 * away from rest: 1 is one panel below, 0 at rest, -1 one panel above.
 */
export function heroPose(d: number, rest: THREE.Quaternion, out: THREE.Quaternion): number {
  if (S.reduced) { out.copy(rest); return 0; }
  if (d >= 0) {
    // lying down with the top to the left, so the spine reads across; then it stands up
    const up = 1 - d;
    tumble(rest, 2.2 * (1 - smoother(0.16, 1, up)), 0.3 * (1 - smoother(0.3, 1, up)), 1.5 * (1 - smoother(0.34, 1, up)), out);
    // it rises a little ahead of its poster
    return 0.27 * Math.pow(Math.sin(Math.PI * Math.min(1, d)), 2);
  }
  const f = Math.min(1, -d);
  tumble(rest, -2.5 * smoothstep(Math.pow(f, 1.2)), -0.35 * smoothstep(f), 0.75 * smoothstep(Math.pow(f, 1.3)), out);
  return f > 0.62 ? 2.2 * Math.pow((f - 0.62) / 0.38, 2.7) : 0;
}

// ── the painted deck ──
/** A poster's words: the lines of the title, each with where it starts and where it comes to
    rest (px from the middle of the poster), and the lines of the caption. */
export interface Parts { title: HTMLElement[]; from: [number, number][]; to: [number, number][]; lines: HTMLElement[]; img: HTMLElement | null }

/** Seconds since the first book appeared, by the clock the books move by. The first title
    rises into its place as that book comes up. */
let since = 0;
/** And since its caption could be read: that waits for the book, but not for long. */
let said = 0;

/**
 * The words of a poster `d` panels from rest, `away` of it scrolled off with the page. The title
 * moves as one piece, always in the middle. The caption comes last, a line at a time and in its
 * own place. When the book turns to its `side`, or opens, its
 * title fades; when another page takes the poster's place (`leaving`), its words are gone before
 * they reach the header. The painting travels more slowly than its poster, so it looks as if it
 * lay behind a window.
 */
function setWords({ title, from, to, lines, img }: Parts, d: number, away: number, leaving: boolean, side: number) {
  const h = DECK.rect.height, still = S.reduced, f = Math.max(0, -d, away), far = Math.abs(d);
  const wait = opening.played ? 0.3 : 0; // the opening's frame has to be wider than a title first, or it is seen in pieces beside the book
  const open = still ? 1 : smoother(0.8, 0.03, d) * smoother(0.15 + wait, 1.1 + wait, since);
  const aside = smoother(0, 0.4, side), read = leaving ? Math.max(left.open, M.open) : M.open;
  const seen = (still || !wait ? 1 : smoother(wait, wait + 0.35, since)) * (still ? 1 : 1 - (leaving ? smoother(0, 0.13, f) : smoother(0.01, 0.12, f))) * (1 - aside) * (1 - read);
  const lag = still ? 0 : d * h * (d > 0 ? -0.1 : 0.05);
  title.forEach((el, i) => {
    const x = lerp(from[i][0], to[i][0], open), y = lerp(from[i][1], to[i][1], open);
    put(el, "transform", `translate(-50%, -50%) translate3d(${x.toFixed(2)}px, ${(y + lag).toFixed(2)}px, 0)`);
    put(el, "opacity", seen.toFixed(3));
    put(el, "visibility", seen < 0.004 ? "hidden" : "inherit");
  });
  lines.forEach((el, i) => {
    const o = still ? 1 : leaving ? 0 : (d > 0 ? 1 - smoother(0.012, 0.17 - 0.03 * i, d) : 1 - smoother(0.02 + 0.025 * i, 0.15 + 0.03 * i, far)) * smoother(0.75, 1.25, said - wait - 0.13 * i);
    // going, the first line leads: they never run into each other, and are gone before the book is over them
    put(el, "transform", still ? "" : `translate3d(0, ${(d > 0 ? 16 * (1 - o) - d * h : d * h * (0.07 + 0.09 * (lines.length - 1 - i))).toFixed(2)}px, 0)`);
    put(el, "opacity", o.toFixed(3));
    put(el, "visibility", o < 0.02 ? "hidden" : "inherit");
  });
  if (img) put(img, "transform", still ? "" : `translate3d(0, ${(-d * 36).toFixed(3)}%, 0) scale(${(1.04 + 0.14 * far + 0.035 * side + (opening.played ? 0.16 * (1 - smoother(0, 1.9, since)) : 0)).toFixed(4)})`); // out of the opening's frame it comes to rest a little after that
}

export const DECK = {
  win: null as HTMLElement | null,
  pin: null as HTMLElement | null, // one screen high; measures the home page's scroll length
  shelfUI: null as HTMLElement | null, // buttons laid over the shelf
  edges: null as HTMLElement | null, // where its row of books goes out of the light, at both sides
  shelfBar: null as HTMLElement | null,
  turns: null as HTMLElement | null, // the length of a book's own page over which it turns
  head: null as HTMLElement | null, // the row of the header
  foot: null as HTMLElement | null, // what stands in the two lower corners
  steps: null as HTMLElement | null, // the way to the book before and the one after
  stage: null as HTMLElement | null, // the canvas the books are drawn on
  lamp: null as HTMLElement | null, // the light that follows the pointer by night: a wide pool,
  glow: null as HTMLElement | null, // and the bright middle of it, which gets there first
  titles: new Map<string, Parts>(),
  drop: new Map<string, number>(), // how much lower than the others a book stands on its poster, in px, for a title with signs under it
  panels: new Map<string, HTMLElement>(),
  spot: null as HTMLElement | null, // the part of the picture kept free for the book
  rest: null as HTMLElement | null, // the same as it is on a poster, whatever the view: titles are set around it
  rect: { left: 0, top: 0, width: 100, height: 100 }, // of the whole picture
  room: { left: 0, top: 0, width: 100, height: 100 }, // of that part
  shelf: { top: 0, height: 100, under: 100 }, // of the shelf and its buttons, and how much of that the buttons take
};
/** All in px from the top of the picture the books are drawn in: of the window or, where that scrolls away with the page, of the deck, which goes with it. */
const read = (el: HTMLElement | null, into: { left?: number; top: number; width?: number; height: number }, from: number) => {
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (into.left !== undefined) into.left = r.left;
  if (into.width !== undefined) into.width = r.width;
  into.top = r.top - from;
  into.height = r.height;
};

/** Frame state derived from scroll. */
export const M = {
  now: 0,
  dt: 0.016,
  y: 0, // smoothed scroll position
  pos: 0, // panels travelled on the home page
  shelf: 0, // 0 last featured book at rest … 1 shelf in place
  side: 0, // on a book's own page: 0 its front, 1 its back, 2 its spine
  open: 0, // 0 closed … 1 it is being read
  speed: 0, // how fast the page is going, in screens a second, eased
  navK: 1, // progress of the current change of view
};

/** Where the lamp hangs, in px: it swings after the pointer, and back to the middle when that is gone. */
const lamp = { x: -1, y: 0, nx: 0, ny: 0 };

/** The header, and the words at the foot, step aside while a poster's title and book pass them.
    If the posters stop there, they come back. */
const pass = { head: 0, foot: 0, y: 0, pos: 0, moved: 0 };
function passEdges(dt: number) {
  if (Math.abs(M.y - pass.y) > 0.5 || Math.abs(M.pos - pass.pos) > 0.0015) pass.moved = M.now;
  pass.y = M.y;
  pass.pos = M.pos;
  const r = M.pos % 1, last = M.pos >= LAST, on = S.mode === "home" && !S.reduced && M.now - pass.moved < 450;
  const k = swap.prev && !S.reduced && swap.off < 1 ? swapK() : 0; // on a book's own page, when another takes its place
  const head = on ? smoother(0.015, 0.1, r) * (1 - smoother(last ? 0.5 : 0.8, last ? 0.72 : 0.97, r)) : smoother(0.08, 0.26, k) * (1 - smoother(0.62, 0.86, k));
  const foot = on && !last ? smoother(0.03, 0.14, r) * (1 - smoother(0.74, 0.94, r)) : 0;
  pass.head += (head - pass.head) * follow(head > pass.head ? 18 : 9, dt);
  pass.foot += (foot - pass.foot) * follow(9, dt);
  if (DECK.head) DECK.head.style.opacity = S.reduced ? "" : (1 - pass.head).toFixed(3);
}

const NAV_MS = 950;
const SWAP_MS = 1050;
let navSeen = 0;
let navStart = -1e9;
let last = 0, lately = 0;
/** Seconds from one frame to the next, `real` ones. After a hiccup things go on from where they were, and skip nothing; but
    where every frame is slow, they still take the time they should: `before` is how long the last one took. */
export const step = (real: number, before: number) => Math.min(real, Math.max(0.05, Math.min(0.34, before)));
let homeKey = "";

/** To the nearest pixel of the screen: a painting whose edge falls between two shows a light line there. */
const whole = (px: number) => { const k = window.devicePixelRatio || 1; return +(Math.round(px * k) / k).toFixed(3); };

/** How things stood when the view changed: a poster leaves from where it was, as it was. */
const left = { side: 0, open: 0 };
/** How much of the posters is scrolled off with the page, in panels. */
let gone = 0;

/** Which book the detail view shows, and the one it is replacing. */
const swap = {
  cur: S.slug,
  prev: null as string | null,
  dir: 1 as 1 | -1,
  start: -1e9,
  side: 0, // how far the old one had turned
  off: 0, // and how much of its poster was scrolled off
  queued: null as null | { slug: string; dir: 1 | -1 },
};
const swapK = () => (S.reduced ? 1 : clamp01((M.now - swap.start) / SWAP_MS));

/** Detail view: bring another book in, using the same movement as scrolling. */
export function showBook(slug: string, dir: 1 | -1) {
  if (slug === swap.cur) { swap.queued = null; return; }
  if (swap.prev && swapK() < 1) { swap.queued = { slug, dir }; return; }
  swap.prev = swap.cur;
  swap.cur = slug;
  swap.dir = dir;
  swap.start = performance.now();
  swap.side = M.side;
  swap.off = gone;
  M.side = gone = 0;
}

/** Which side a book shows on its own page. */
export const sideOf = (slug: string) => (slug === swap.prev ? swap.side : slug === S.slug ? M.side : 0);

/** Where a book's panel belongs right now, in panels from rest; null when it has no place. */
export function deckOffset(slug: string): number | null {
  if (S.mode === "cart" || S.mode === "page") return null;
  if (S.mode === "home") {
    const i = FEATURED.indexOf(slug);
    if (i < 0) return null;
    const d = i - M.pos;
    return Math.abs(d) >= 1 ? null : d;
  }
  const k = swapK();
  if (slug === swap.cur) return swap.prev ? swap.dir * (1 - smoother(0, 1, k)) : 0;
  if (slug === swap.prev && k < 1 && swap.off < 1) return lerp(-swap.off, swap.off > 0.04 ? -1 : -swap.dir, smoother(0, 1, k));
  return null;
}

// ── page metrics ──
const pinHeight = () => DECK.pin?.offsetHeight || window.innerHeight;
export const sectionPx = () => pinHeight() * SECTION;
export const heroRestY = (i: number) => Math.round(sectionPx() * i);
export const shelfRestY = () => Math.round(sectionPx() * (LAST + HANDOVER + 0.04));
/** Which panel the page is on when it is scrolled to `y`, and back again. */
export const panelAt = (y: number) => panels(y / sectionPx());
export function panelY(p: number) {
  let a = 0, b = LAST + HANDOVER;
  for (let i = 0; i < 24; i++) { const t = (a + b) / 2; if (panels(t) < p) a = t; else b = t; }
  return ((a + b) / 2) * sectionPx();
}

// ── writing to the page ──
// Every value below is written each frame. Keeping the last one means an idle frame costs nothing,
// and a moving one only touches what actually moved.
let written = new WeakMap<Element, Map<string, string>>();
export function put(el: HTMLElement | null | undefined, prop: string, value: string) {
  if (!el) return;
  let had = written.get(el);
  if (!had) written.set(el, (had = new Map()));
  if (had.get(prop) === value) return;
  had.set(prop, value);
  if (prop.startsWith("--")) el.style.setProperty(prop, value);
  else el.style[prop as "opacity"] = value;
}
/** Forget what was written, so the next frame sets everything again. */
const forget = () => { written = new WeakMap(); };

/** What is heard of the posters: each as it leaves its place, once, and the books as they come together on the shelf. */
const heard = { stop: 0, pos: 0, left: false, shelf: false };
function hear(jumped: boolean, dt: number) {
  const { pos } = M, at = Math.round(pos), quick = Math.abs(pos - heard.pos) / dt;
  heard.pos = pos;
  if (jumped || (Math.abs(pos - at) < 0.1 && quick < 1.2)) { heard.stop = at; heard.left = false; }
  else if (!heard.left && Math.abs(pos - heard.stop) > 0.14) {
    heard.left = true;
    if (heard.stop !== LAST || pos < LAST) sound.poster(Math.sign(pos - heard.stop)); // the last of them gives way to the shelf
  }
  if (jumped || pos < LAST + 0.1) heard.shelf = jumped && pos > LAST;
  else if (!heard.shelf && pos > LAST + 0.22) { heard.shelf = true; sound.gather(); }
}

/** Jump the smoothed scroll to the real one, e.g. after a change of view. */
export function snapScroll() {
  M.y = window.scrollY;
  jump = true;
}
let jump = true;
let seen = 0; // where the page was a frame ago

/** On a book's own page: whether its poster has arrived. What is said of the book waits for that. */
let here = 1;
let edged = 0; // how far the edges of the shelf are in place
const panelSnap = new Map<string, number | null>(); // offsets when the view changed
const panelNow = new Map<string, number | null>();

/** Whatever moves by itself for a while, called once a frame with the seconds since the last. It takes itself out when it has come to rest. */
export const moving = new Set<(dt: number) => void>();

/** Parts of the page whose covers tip with its speed. */
export const leaning = new Set<HTMLElement>();
const speed: Damped = { v: 0, vel: 0 };

/** Advance everything by one frame. Called before the 3D stage renders, with the browser's own time
    for that frame: a clock read here would run a little early or late each time, and the page with it. */
export function tick(at?: number) {
  const now = at || performance.now();
  S.glide?.(now); // the page itself first, so everything below reads the same scroll
  const was = now - last, dt = Math.max(0.001, step(was / 1000, lately));
  last = now;
  lately = was / 1000;
  M.now = now;
  M.dt = dt;
  if (S.live) since += dt;
  if (S.live || (now > 700 && !opening.on)) said += Math.min(0.2, was / 1000); // `now` counts from when the page was asked for

  if (navSeen !== S.nav) {
    navStart = navSeen ? now : -1e9; // the first painting is simply there
    navSeen = S.nav;
    for (const slug of DECK.panels.keys()) {
      const d = panelNow.get(slug) ?? null;
      panelSnap.set(slug, d === null ? null : Math.max(-1, d - gone));
    }
    left.side = M.side;
    left.open = M.open;
    swap.cur = S.slug;
    swap.prev = null;
    swap.queued = null;
  }
  M.navK = S.reduced ? 1 : smoother(0, 1, (now - navStart) / NAV_MS);

  if (swap.prev && swapK() >= 1) {
    swap.prev = null;
    if (swap.queued) {
      const q = swap.queued;
      swap.queued = null;
      showBook(q.slug, q.dir);
    }
  }

  const target = window.scrollY;
  // taken there at once, by a link or a key, or already past the books: nothing between is played out over the new place
  const moved = target - seen;
  if (Math.abs(moved) > pinHeight() * 1.5) jump = true;
  seen = target;
  M.speed = damp(speed, jump || S.reduced ? 0 : Math.max(-4, Math.min(4, moved / dt / (window.innerHeight || 1))), 0.22, dt);
  if (Math.abs(M.speed) < 0.004) M.speed = 0;
  scrubAll(target);
  for (const run of moving) run(dt);
  for (const el of leaning) put(el, "--lean", (M.speed / 4).toFixed(3));
  if (jump || (S.mode === "home" && target - sectionPx() * PINNED > pinHeight() * 0.98)) M.y = target;
  M.y += (target - M.y) * (S.reduced ? 1 : follow(RATE.scroll, dt));
  if (Math.abs(target - M.y) < 0.1) M.y = target;

  let release = 0, side = 0;
  if (S.mode === "home") {
    const px = sectionPx();
    const t = M.y / px;
    release = Math.max(0, target - px * PINNED);
    const goal = panels(t);
    if (jump || S.reduced || release > pinHeight() * 0.98) M.pos = goal; // out of sight there is nothing to play out
    else {
      const up = goal > M.pos;
      const slow = up ? M.pos >= LAST - 1e-4 : M.pos > LAST;
      const step = slow ? (dt / GATHER_S) * (1 + release / 160) : dt * PANELS_S; // already scrolling past: hurry
      const next = M.pos + Math.max(-step, Math.min(step, goal - M.pos));
      M.pos = up && !slow ? Math.min(next, Math.max(LAST, M.pos)) : next;
    }
    hear(jump, dt);
    jump = false;
    M.shelf = clamp01(M.pos - LAST);
    reportHome(release);
  } else if (S.mode === "detail") {
    // where the window has no room beside the book, it scrolls away with the page instead of turning
    const run = S.turning && DECK.turns ? DECK.turns.offsetHeight - winPx() : 0;
    release = Math.max(0, target - run);
    if (run > 0) side = sideAt(clamp01(M.y / run));
    reportBook(release);
  } else if (S.mode === "cart") release = target;
  M.side += (side - M.side) * (S.reduced ? 1 : follow(16, dt)); // eased once more, for when another book takes its place
  M.open += ((S.mode === "open" ? 1 : 0) - M.open) * (S.reduced ? 1 : follow(6, dt));

  if (DECK.lamp && DECK.glow && S.night) {
    const x = S.pointer.on ? S.pointer.x : window.innerWidth / 2, y = S.pointer.on ? S.pointer.y : window.innerHeight * 0.44;
    const first = S.reduced || lamp.x < 0, far = first ? 1 : follow(4.5, dt), near = first ? 1 : follow(10, dt);
    lamp.x += (x - lamp.x) * far;
    lamp.y += (y - lamp.y) * far;
    lamp.nx += (x - lamp.nx) * near;
    lamp.ny += (y - lamp.ny) * near;
    const s = now / 1000, breath = S.reduced ? 1 : 0.95 + 0.03 * Math.sin(s * 1.7) + 0.02 * Math.sin(s * 4.3 + Math.sin(s * 0.9) * 2); // a flame is never quite still
    put(DECK.lamp, "transform", `translate3d(${lamp.x.toFixed(1)}px, ${lamp.y.toFixed(1)}px, 0)`);
    put(DECK.glow, "transform", `translate3d(${lamp.nx.toFixed(1)}px, ${lamp.ny.toFixed(1)}px, 0)`);
    put(DECK.glow, "opacity", breath.toFixed(2));
  }

  const shift = TOUCH ? 0 : release; // there they lie on the page, and leave with it by themselves: `.pinned`
  gone = release / (DECK.rect.height || 1);
  // scrolled out of sight, or on a page that has none: neither the posters nor the books are drawn
  S.idle = S.mode === "page" ? M.navK >= 1 : S.mode !== "open" && M.navK >= 1 && gone > 0.997;
  put(DECK.win, "contentVisibility", S.idle ? "hidden" : "visible");
  put(DECK.stage, "visibility", S.idle ? "hidden" : "visible");
  passEdges(dt);
  if (DECK.turns) {
    put(DECK.turns, "--face", M.side.toFixed(4));
    put(DECK.turns, "--gone", gone.toFixed(3));
  }
  if (DECK.foot) {
    const a = (S.mode === "home" ? 1 - smoother(0, 0.2, M.shelf) : S.mode === "detail" ? here : 0) * clamp01(1 - release / 120) * (1 - pass.foot);
    put(DECK.foot, "opacity", a.toFixed(3));
    put(DECK.foot, "visibility", a > 0.02 ? "visible" : "hidden");
  }
  if (DECK.shelfUI) {
    const a = S.mode === "home" ? smoother(0.93, 0.995, M.shelf) * smoother(0.86, 1, M.navK) : 0; // once the books stand there again
    put(DECK.shelfUI, "opacity", a.toFixed(3));
    put(DECK.shelfUI, "visibility", a > 0.02 ? "visible" : "hidden");
    put(DECK.shelfUI, "translate", shift ? `0 ${-shift}px` : "none");
  }

  if (DECK.edges) {
    // they belong to the wall of the shelf: they come up with it, and are there before the first book is
    const on = S.mode === "home" && !S.flatShelf && M.navK > 0.55 ? 1 : 0;
    edged += (on - edged) * (S.reduced ? 1 : follow(9, dt));
    const a = M.shelf > 0 || S.mode !== "home" ? edged : 0;
    put(DECK.edges, "opacity", a.toFixed(3));
    put(DECK.edges, "visibility", a > 0.01 && gone < 1 ? "visible" : "hidden");
    put(DECK.edges, "translate", `0 ${whole((S.mode === "home" ? 1 - M.shelf : 0) * (DECK.rect.height || pinHeight()) * 1.26 - shift)}px`); // its upper edge is soft and stands above the window: it starts from right below it
  }

  if (DECK.steps) {
    const a = S.mode === "home" ? (S.flatShelf ? 0 : smoother(0.93, 0.995, M.shelf)) * smoother(0.86, 1, M.navK) : S.mode === "detail" ? here * (1 - smoother(0.02, 0.2, M.side)) : 0;
    const seen = a * clamp01(1 - release / 120);
    put(DECK.steps, "opacity", seen.toFixed(3));
    put(DECK.steps, "visibility", seen > 0.02 ? "visible" : "hidden");
  }

  // place the painted panels
  if (DECK.win) put(DECK.win, "translate", shift ? `0 ${-whole(shift)}px` : "none");
  const tall = DECK.rect.height || pinHeight(); // it has no size of its own while a page without a poster is open
  for (const [slug, el] of DECK.panels) {
    let d = deckOffset(slug);
    const leaving = d === null; // if it is still to be seen, another page is taking its place
    if (M.navK < 1) {
      const from = panelSnap.get(slug) ?? null;
      if (d === null && from !== null) d = lerp(from, from > 0 && S.mode !== "home" ? 1 : -1, M.navK);
      else if (d !== null) d = lerp(from ?? 1, d, M.navK);
    }
    if (d !== null && Math.abs(d) >= 1) d = null;
    panelNow.set(slug, d);
    put(el, "visibility", d === null ? "hidden" : "visible");
    if (d !== null) {
      put(el, "transform", `translate3d(0, ${whole(d * tall)}px, 0)`);
      if (slug === FEATURED[LAST]) put(el, "--off", (S.mode === "home" ? smoother(0, 0.06, -d) : 0).toFixed(3)); // the shelf's ground is its own
      const parts = DECK.titles.get(slug);
      if (parts) setWords(parts, d, S.mode === "detail" && slug !== swap.prev ? gone : 0, leaving, leaving ? left.side : slug === swap.prev ? swap.side : M.side);
    }
  }
  here = 1 - smoother(0.015, 0.2, Math.abs(panelNow.get(S.slug) ?? 0));
  put(DECK.turns, "--here", here.toFixed(3));
  if (!S.idle) {
    const from = TOUCH && DECK.win ? DECK.win.getBoundingClientRect().top : 0;
    read(DECK.win, DECK.rect, from);
    read(DECK.spot, DECK.room, from);
    read(DECK.shelfUI, DECK.shelf, from);
    if (DECK.shelfBar) DECK.shelf.under = DECK.shelfBar.offsetHeight;
  }
  inkEdges();
}

const HEAD = 72, FOOT = 128; // the header, and the row in the lower corners, as in the stylesheet

/** Both lie across the posters: each takes the ink of the one it is on, exactly as the edge passes. */
function inkEdges() {
  const on = (at: number) => {
    const i = Math.floor(M.pos + at);
    return S.mode === "home" && i <= LAST && M.pos <= LAST ? lit(bookBySlug(FEATURED[i]), S.night).ink : "var(--ink)";
  };
  const h = DECK.rect.height || 1;
  put(DECK.head?.parentElement, "--on", on(HEAD / 2 / h));
  put(DECK.foot, "--on", on(1 - FOOT / 2 / h));
}

/** The section across the middle of the window lends the whole page its ink. */
function reportHome(release: number) {
  let ground = "", first = Infinity;
  if (release > 0) for (const g of groundsNow()) {
    const top = g.top - seen, mid = window.innerHeight * 0.56;
    first = Math.min(first, top);
    if (top < mid && g.bottom - seen > mid) ground = g.el.dataset.ground!;
  }
  const v: HomeView = {
    zone: first < HEAD / 2 ? "below" : M.shelf > 0.5 ? "shelf" : "hero",
    hero: Math.min(LAST, Math.max(0, Math.round(M.pos))),
    released: release > 24,
    ground,
  };
  const key = Object.values(v).join();
  if (key !== homeKey) {
    homeKey = key;
    S.onHome(v);
  }
}
/** What a book's own page shows: a side of the book, or what comes after it. */
let bookKey = "";
function reportBook(release: number) {
  const h = DECK.rect.height || window.innerHeight;
  const v: BookPageView = { side: Math.round(M.side), released: release > 24, gone: release > h * 0.55 };
  const key = Object.values(v).join();
  if (key !== bookKey) {
    bookKey = key;
    S.onBookPage(v);
  }
}
/** Report again on the next frame, e.g. after coming back to a page. */
export function reportAgain() {
  homeKey = bookKey = "";
  measureAgain();
  forget();
}
