// ─── Motion ─────────────────────────────────────────────────────────────────
// One choreography, shared by every book. The painted panels (DOM) and the
// books (3D) are both pure functions of the same smoothed scroll position,
// advanced once per frame, so they can never drift apart.
import * as THREE from "three";
import { FEATURED, bookBySlug } from "./site.config";
import { lit } from "./ink";
import { S, clamp01, isStacked, lerp, type HomeView } from "./stageState";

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

export const RATE = { scroll: 25, rotation: 11 };

// ── home page rhythm ──
export const LAST = FEATURED.length - 1;
/** Screens of scroll given to each featured book. */
export const SECTION = 1.25;
/** Sections of scroll in which the last painting leaves and the shelf arrives. */
const HANDOVER = 1.6;
/** An even walk with soft ends: this is a long, quiet move, not a page turn. */
const gather = (u: number) => lerp(u, u * u * (3 - 2 * u), 0.7);
/** However hard the page is flung, the shelf takes at least this long to gather, in seconds. */
const GATHER_S = 1.7;
/** And no more than this many paintings pass in a second. */
const PANELS_S = 4;
/** The stage stays pinned for this many sections: every book, the shelf's arrival, and a rest. */
export const PINNED = LAST + HANDOVER + 0.16;

/** Books hold still around rest and glide in between: t in sections → panels travelled. */
export function travel(t: number): number {
  const i = Math.floor(t);
  const r = t - i;
  return i + 0.2 * r + 0.8 * smoother(0.14, 0.895, r);
}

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
export const DECK = {
  win: null as HTMLElement | null,
  pin: null as HTMLElement | null, // one screen high; measures the home page's scroll length
  shelfUI: null as HTMLElement | null, // buttons laid over the shelf
  shelfBar: null as HTMLElement | null,
  tab: null as HTMLElement | null, // buttons at the foot of the picture on the detail view
  dial: null as HTMLElement | null,
  panels: new Map<string, HTMLElement>(),
  spot: null as HTMLElement | null, // the part of the picture kept free for the book
  rect: { left: 0, top: 0, width: 100, height: 100 }, // of the whole picture
  room: { left: 0, top: 0, width: 100, height: 100 }, // of that part
  shelf: { top: 0, height: 100, under: 100 }, // of the shelf and its buttons, and how much of that the buttons take
};
const read = (el: HTMLElement | null, into: { left?: number; top: number; width?: number; height: number }) => {
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (into.left !== undefined) into.left = r.left;
  if (into.width !== undefined) into.width = r.width;
  into.top = r.top;
  into.height = r.height;
};

/** Frame state derived from scroll. */
export const M = {
  now: 0,
  dt: 0.016,
  y: 0, // smoothed scroll position
  pos: 0, // panels travelled on the home page
  shelf: 0, // 0 last featured book at rest … 1 shelf in place
  navK: 1, // progress of the current change of view
};

const NAV_MS = 950;
const SWAP_MS = 1050;
let navSeen = 0;
let navStart = -1e9;
let last = 0;
let homeKey = "";

/** Which book the detail view shows, and the one it is replacing. */
const swap = {
  cur: S.slug,
  prev: null as string | null,
  dir: 1 as 1 | -1,
  start: -1e9,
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
}

/** Where a book's panel belongs right now, in panels from rest; null when it has no place. */
export function deckOffset(slug: string): number | null {
  if (S.mode === "home") {
    const i = FEATURED.indexOf(slug);
    if (i < 0) return null;
    const d = i - M.pos;
    return Math.abs(d) >= 1 ? null : d;
  }
  const k = swapK();
  if (slug === swap.cur) return swap.prev ? swap.dir * (1 - smoother(0, 1, k)) : 0;
  if (slug === swap.prev && k < 1) return -swap.dir * smoother(0, 1, k);
  return null;
}

// ── page metrics ──
const pinHeight = () => DECK.pin?.offsetHeight || window.innerHeight;
export const sectionPx = () => pinHeight() * SECTION;
export const heroRestY = (i: number) => Math.round(sectionPx() * i);
export const shelfRestY = () => Math.round(sectionPx() * (LAST + HANDOVER + 0.04));

/** Jump the smoothed scroll to the real one, e.g. after a change of view. */
export function snapScroll() {
  M.y = window.scrollY;
  jump = true;
}
let jump = true;

const panelSnap = new Map<string, number | null>(); // offsets when the view changed
const panelNow = new Map<string, number | null>();

/** Advance everything by one frame. Called before the 3D stage renders. */
export function tick() {
  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  M.now = now;
  M.dt = dt;

  if (navSeen !== S.nav) {
    navStart = navSeen ? now : -1e9; // the first painting is simply there
    navSeen = S.nav;
    for (const slug of DECK.panels.keys()) panelSnap.set(slug, panelNow.get(slug) ?? null);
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
  M.y += (target - M.y) * (S.reduced ? 1 : follow(RATE.scroll, dt));
  if (Math.abs(target - M.y) < 0.1) M.y = target;

  let release = 0;
  if (S.mode === "home") {
    const px = sectionPx();
    const t = M.y / px;
    release = Math.max(0, target - px * PINNED);
    const goal = t <= LAST ? travel(t) : LAST + gather(Math.min(1, (t - LAST) / HANDOVER));
    if (jump || S.reduced) M.pos = goal;
    else {
      const up = goal > M.pos;
      const slow = up ? M.pos >= LAST - 1e-4 : M.pos > LAST;
      const step = slow ? (dt / GATHER_S) * (1 + release / 160) : dt * PANELS_S; // already scrolling past: hurry
      const next = M.pos + Math.max(-step, Math.min(step, goal - M.pos));
      M.pos = up && !slow ? Math.min(next, Math.max(LAST, M.pos)) : next;
    }
    jump = false;
    M.shelf = clamp01(M.pos - LAST);
    reportHome(release);
  } else if (S.mode !== "open" && isStacked()) release = target; // the picture scrolls away with the page

  const away = S.mode === "home" ? 0 : release;
  if (DECK.tab) DECK.tab.style.translate = `0 ${-away}px`;
  if (DECK.dial) DECK.dial.style.opacity = clamp01(1 - away / 40).toFixed(3);
  if (DECK.shelfUI) {
    const a = S.mode === "home" ? smoother(0.93, 0.995, M.shelf) : 0;
    DECK.shelfUI.style.opacity = a.toFixed(3);
    DECK.shelfUI.style.visibility = a > 0.02 ? "visible" : "hidden";
    DECK.shelfUI.style.translate = release ? `0 ${-release}px` : "none";
  }

  // place the painted panels
  if (DECK.win) DECK.win.style.translate = release ? `0 ${-release}px` : "none";
  for (const [slug, el] of DECK.panels) {
    let d = deckOffset(slug);
    if (M.navK < 1) {
      const from = panelSnap.get(slug) ?? null;
      if (d === null && from !== null) d = lerp(from, from > 0 && S.mode !== "home" ? 1 : -1, M.navK);
      else if (d !== null) d = lerp(from ?? 1, d, M.navK);
    }
    if (d !== null && Math.abs(d) >= 1) d = null;
    panelNow.set(slug, d);
    el.style.visibility = d === null ? "hidden" : "visible";
    if (d !== null) {
      el.style.transform = `translate3d(0, ${(d * 100).toFixed(3)}%, 0)`;
    }
  }
  read(DECK.win, DECK.rect);
  read(DECK.spot, DECK.room);
  read(DECK.shelfUI, DECK.shelf);
  if (DECK.shelfBar) DECK.shelf.under = DECK.shelfBar.offsetHeight;
  inkEdges();
}

const HEAD = 72; // the header's height, as in the stylesheet

/** The header and the dial lie across the posters: each takes the ink of the one it is on, exactly as the edge passes. */
const edges = { head: "", dial: "" };
function inkEdges() {
  const on = (at: number) => {
    const i = Math.floor(M.pos + at);
    return S.mode === "home" && i <= LAST && M.pos <= LAST ? lit(bookBySlug(FEATURED[i]), S.night) : null;
  };
  const h = DECK.rect.height || 1, root = document.documentElement.style;
  const head = on(HEAD / 2 / h), dial = on(1 - 48 / h), key = dial ? dial.ink + dial.pop : "";
  if (edges.head !== (head?.ink ?? "")) root.setProperty("--head-ink", (edges.head = head?.ink ?? "") || "var(--ink)");
  if (edges.dial !== key) {
    edges.dial = key;
    root.setProperty("--dial-ink", dial?.ink ?? "var(--ink)");
    root.setProperty("--dial-pop", dial?.pop ?? "var(--accent)");
  }
}

function reportHome(release: number) {
  const head = HEAD / 2;
  let ink = "", first = Infinity;
  if (release > 0) document.querySelectorAll<HTMLElement>("[data-sec]").forEach((el) => {
    const r = el.getBoundingClientRect();
    first = Math.min(first, r.top);
    if (r.top < head && r.bottom > head) ink = getComputedStyle(el).color;
  });
  const v: HomeView = {
    zone: first < head ? "below" : M.shelf > 0.5 ? "shelf" : "hero",
    hero: Math.min(LAST, Math.max(0, Math.round(M.pos))),
    released: release > 24,
    ink,
    covered: first < HEAD,
  };
  const key = Object.values(v).join();
  if (key !== homeKey) {
    homeKey = key;
    S.onHome(v);
  }
}
/** Report the home view again on the next frame, e.g. after coming back to it. */
export function resetHome() {
  homeKey = "";
}
