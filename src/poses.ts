// ─── Where each book belongs ────────────────────────────────────────────────
// Every book asks the same function for its place on every frame.
import * as THREE from "three";
import { BOOKS, FEATURED, SET, bookBySlug, thickness, type Book } from "./site.config";
import { S, BOOK_H, BOOK_W, CAM_Z, VIEW_H, clamp01, isNarrow, lerp, type BookView } from "./stageState";
import {
  DECK, LAST, M, PANEL_GAP, Q_COVER, Q_REST, Q_SPINE, Q_VIEW_BACK, Q_VIEW_SPINE,
  damp, deckOffset, heroPose, smoother, type Damped,
} from "./motion";
import { STACK, playTick, playTurn, row } from "./play";

export interface Pose {
  p: THREE.Vector3;
  q: THREE.Quaternion;
  s: number;
  on: boolean; // false: this book has no place in the current view
  lean: number; // how much it minds the cursor, 0..1
  rigid: boolean; // moves as one with its neighbours: no easing of its own
}
export const makePose = (): Pose => ({ p: new THREE.Vector3(0, -30, 0), q: new THREE.Quaternion(), s: 1, on: false, lean: 0, rigid: false });

const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();

const unit = () => VIEW_H / S.size.h; // world units per css px at z = 0
const worldX = (px: number) => (px - S.size.w / 2) * unit();
const worldY = (py: number) => (S.size.h / 2 - py) * unit();

// ── in front of a painting ──
const viewQ = (v: BookView) => (v === "back" ? Q_VIEW_BACK : v === "spine" ? Q_VIEW_SPINE : Q_REST);
const viewS = (v: BookView) => (v === "spine" ? 0.92 : 1); // seen edge-on it comes nearer, and must still fit
const turned = { view: "front" as BookView, start: -1e9, from: Q_REST.clone(), now: Q_REST.clone(), fromS: 1, s: 1 };
/** Rest pose on the detail view, turning evenly between front, spine and back. */
function restFor() {
  if (turned.view !== S.view) {
    turned.view = S.view;
    turned.start = M.now;
    turned.from.copy(turned.now);
    turned.fromS = turned.s;
  }
  const k = S.reduced ? 1 : smoother(0, 1, (M.now - turned.start) / 1000);
  turned.s = lerp(turned.fromS, viewS(S.view), k);
  return turned.now.slerpQuaternions(turned.from, viewQ(S.view), k);
}

/** Height at the foot of the picture taken up by the words or buttons there, in css px. */
const foot: Damped = { v: 40, vel: 0 };
function heroScale() {
  const { width, height } = DECK.rect;
  return (Math.min((height - foot.v) * 0.905, width * 1.1) * unit()) / BOOK_H;
}

/** `d` panels away from rest. Identical for every book. */
function onPanel(d: number, rest: THREE.Quaternion, out: Pose) {
  const { left, top, width, height } = DECK.rect;
  const lift = heroPose(d, rest, out.q);
  out.s = heroScale();
  out.p.set(
    worldX(left + width / 2),
    worldY(top + (height - foot.v) * 0.485 + (d - lift) * (height + PANEL_GAP)),
    0
  );
  out.lean = 1;
  out.on = true;
}

// ── on the shelf ──
interface Slot { rel: number; x: Damped; turn: Damped; pull: Damped; push: Damped; sink: number; moving: boolean; wait: number; seen: number }
const slots = new Map<string, Slot>();
const ROOM_GAP = 1.15; // extra space between two groups on the shelf
const SPINE_Z = -2.6; // spines stand a little behind the book that faces out
const shelf = {
  s: 1, y: 0,
  edge: 1, // where the row begins beside the book that faces out
};

const depthFix = (z: number) => (CAM_Z - z) / CAM_Z; // keep screen position at another depth

/** Advance the shelf's own movement (choosing, re-arranging) by one frame. */
export function shelfTick() {
  playTick(M.dt);
  playTurn(STACK, 0.35, _q);
  LEAN.copy(_q).multiply(Q_STACK);
  damp(foot, S.mode === "home" ? (isNarrow() ? 104 : 48) : 36, 0.4, M.dt);
  const order = S.order.length ? S.order : BOOKS.map((b) => b.slug);
  const n = order.length;
  const half = Math.floor(n / 2);
  const sel = Math.max(0, order.indexOf(S.selected));
  const { top, height } = DECK.rect;
  const room = window.innerWidth < 1280 ? height - 112 : height * 0.845; // the shelf's buttons sit below
  const hPx = Math.min(room, S.size.w * 0.68 * (BOOK_H / BOOK_W));
  shelf.s = (hPx * unit()) / BOOK_H;
  shelf.y = worldY(top + 5 + room / 2);

  const face = CAM_Z / (CAM_Z - SPINE_Z);

  shelf.edge = (BOOK_W / 2 + 0.78) * shelf.s;

  const place = new Map<string, { x: number; rel: number }>([[order[sel], { x: 0, rel: 0 }]]);
  for (const dir of [1, -1] as const) {
    let edge = shelf.edge;
    for (let k = 1; k <= (dir === 1 ? n - 1 - half : half); k++) {
      const at = (sel + dir * k + n) % n, slug = order[at];
      if (S.groups[at] !== S.groups[(at - dir + n) % n]) edge += ROOM_GAP * shelf.s;
      const t = thickness(bookBySlug(slug)) * shelf.s * face;
      place.set(slug, { x: dir * (edge + t / 2), rel: dir * k });
      edge += t + 0.55 * shelf.s;
    }
  }

  const hovered = S.mode === "home" && !row.held && S.hover ? place.get(S.hover) : undefined;
  const pulled = hovered?.rel ? hovered : undefined;
  for (const slug of order) {
    const to = place.get(slug)!;
    let o = slots.get(slug);
    if (!o) {
      o = {
        rel: to.rel, x: { v: to.x, vel: 0 }, turn: { v: to.rel === 0 ? 1 : 0, vel: 0 }, pull: { v: 0, vel: 0 }, push: { v: 0, vel: 0 },
        sink: 0, moving: false, wait: 0, seen: S.arranged,
      };
      slots.set(slug, o);
    }
    const hidden = S.mode !== "home" || M.shelf < 0.05;
    const rearranged = o.seen !== S.arranged;
    if (hidden) {
      o.x.v = to.x; o.x.vel = 0; o.turn.v = to.rel === 0 ? 1 : 0; o.turn.vel = 0; o.sink = S.flatShelf ? 1 : 0; o.moving = false;
    } else if (to.rel !== o.rel || rearranged) {
      // round the end of the shelf, or into a new order: down, across, and up again
      if (Math.abs(to.rel - o.rel) > n / 2 || (rearranged && to.rel !== o.rel)) {
        o.moving = true;
        o.wait = rearranged ? Math.abs(to.rel) * 0.035 : 0;
      }
    }
    o.rel = to.rel;
    o.seen = S.arranged;
    if (o.wait > 0) o.wait -= M.dt;
    else if (o.moving || S.flatShelf) {
      o.sink = S.reduced ? 1 : Math.min(1, o.sink + M.dt / 0.42);
      if (o.sink >= 1 && o.moving) { o.moving = false; o.x.v = to.x; o.x.vel = 0; o.turn.v = to.rel === 0 ? 1 : 0; o.turn.vel = 0; }
    } else o.sink = S.reduced ? 0 : Math.max(0, o.sink - M.dt / 0.55);
    if (!o.moving) {
      damp(o.x, to.x, 0.26, M.dt);
      damp(o.turn, to.rel === 0 ? 1 : 0, 0.26, M.dt);
    }
    damp(o.pull, S.hover === slug && to.rel !== 0 && !row.held ? 1 : 0, 0.16, M.dt);
    // the books beside the one being pulled out make a little room
    const from = pulled ? to.rel - pulled.rel : 0;
    damp(o.push, from && to.rel ? Math.sign(from) * 0.42 * Math.exp(-0.8 * (Math.abs(from) - 1)) : 0, 0.2, M.dt);
  }
}

function onShelf(book: Book, out: Pose) {
  const o = slots.get(book.slug);
  if (!o) { out.on = false; return; }
  const { s } = shelf;
  const c = clamp01(o.turn.v), pull = clamp01(o.pull.v);
  const x = o.x.v + row.v + o.push.v * s;
  const faceZ = lerp(SPINE_Z, 0, c) + pull * 1.7;
  const z = faceZ - s * lerp(BOOK_W / 2, thickness(book) / 2, c);
  // the row comes up from below on both sides of the last featured book, nearest first
  const k = Math.abs(o.rel);
  const isLast = book.slug === FEATURED[LAST];
  const a = 0.3 + 0.03 * Math.max(0, k - 1);
  const rise = isLast ? 1 : smoother(a, a + 0.45, M.shelf);
  const down = (1 - rise) + smoother(0, 1, o.sink);
  out.s = s;
  out.p.set(x * depthFix(faceZ), shelf.y * depthFix(faceZ) + pull * 0.3 * s - down * 1.55 * BOOK_H * s, z);
  out.q.slerpQuaternions(Q_SPINE, Q_COVER, c + pull * 0.09); // pulled out, a spine lets a little of its cover show
  out.lean = c;
  out.on = down < 0.999;
}

// ── the open book ──
const Q_OPEN = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.42, 0, 0));
const openSide: Damped = { v: 1, vel: 0 };
function open(book: Book, out: Pose) {
  const { left, top, width, height } = DECK.rect;
  const u = unit();
  const spread = 2 * BOOK_W + thickness(book);
  const roomH = height - (isNarrow() ? 112 : 60); // the reading tools sit below
  if (isNarrow()) {
    out.s = Math.min((width * 0.98 * u) / BOOK_W, (roomH * 0.94 * u) / (BOOK_H * 0.93));
    const side = damp(openSide, S.page % 2 === 0 ? -1 : 1, 0.34, M.dt); // even folios are on the right-hand page
    out.p.set(worldX(left + width / 2) + side * (BOOK_W / 2) * out.s * 0.97, worldY(top + roomH / 2), 0);
  } else {
    out.s = Math.min((width * 0.86 * u) / spread, (roomH * 0.87 * u) / (BOOK_H * 0.93));
    out.p.set(worldX(left + width / 2), worldY(top + roomH / 2), 0);
  }
  out.q.copy(Q_OPEN);
  out.lean = 0.3; // it is being read: barely
  out.on = true;
}

// ── the cart's stack ──
const FLAT = new THREE.Quaternion().setFromRotationMatrix(
  // lying down, cover up, spine to the reader
  new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0))
);
const Q_STACK = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.3);
const LEAN = Q_STACK.clone(); // the stack as it is held now: it turns as one
const UP = new THREE.Vector3(0, 1, 0);
const AIR = 0.03;

function stack() {
  const { left, top, width, height } = DECK.rect;
  const u = unit();
  const extra = S.slipcase ? 0.36 : 0;
  const total = S.cart.reduce((a, slug) => a + thickness(bookBySlug(slug)) + AIR, 0) + extra;
  const s = Math.min((width * u * 0.7) / BOOK_H, (height * u * 0.66) / (total + 2.4), 1.05);
  const near = depthFix((BOOK_W / 2) * s); // centred by the spines, which are nearest
  return { s, total, x: worldX(left + width / 2) * near, y: worldY(top + height * 0.52) * near };
}

function inStack(book: Book, out: Pose) {
  const at = S.cart.indexOf(book.slug);
  if (at < 0) { out.on = false; return; }
  const { s, total, x, y } = stack();
  let h = -total / 2 + (S.slipcase ? 0.18 : 0);
  for (let i = 0; i < at; i++) h += thickness(bookBySlug(S.cart[i])) + AIR + (S.slipcase && i === 2 ? 0.18 : 0);
  h += thickness(book) / 2;
  const boxed = S.slipcase && at < SET.slugs.length;
  const yaw = boxed ? 0 : [0.05, -0.07, 0.03, -0.035, 0.08, -0.02, 0.06, -0.05, 0.02][at % 9];
  out.s = s;
  _p.set(boxed ? 0 : yaw * 2, h, 0).multiplyScalar(s).applyQuaternion(LEAN);
  out.p.set(x + _p.x, y + _p.y, _p.z);
  out.q.copy(LEAN).multiply(_q.setFromAxisAngle(UP, yaw)).multiply(FLAT);
  out.rigid = true;
  out.on = true;
}

/** The slipcase around the bottom three books, in the stack's own space. */
export function slipcasePose(out: Pose) {
  const { s, total, x, y } = stack();
  const inner = SET.slugs.reduce((a, slug) => a + thickness(bookBySlug(slug)) + AIR, 0);
  _p.set(0, -total / 2 + 0.18 + inner / 2, 0).multiplyScalar(s).applyQuaternion(LEAN);
  out.s = s;
  out.p.set(x + _p.x, y + _p.y, _p.z);
  out.q.copy(LEAN);
  out.on = S.slipcase && S.mode === "cart";
  return inner;
}

const _hero = makePose();

export function placeBook(book: Book, out: Pose) {
  out.on = false;
  out.lean = 0;
  out.rigid = false;
  if (S.mode === "page") return;
  if (S.mode === "cart") { inStack(book, out); return; }
  if (S.mode === "open") { if (book.slug === S.slug) open(book, out); return; }
  if (S.mode === "detail") {
    const d = deckOffset(book.slug);
    if (d === null) return;
    const mine = book.slug === S.slug;
    onPanel(d, mine ? restFor() : Q_REST, out);
    if (mine) out.s *= turned.s;
    return;
  }
  // home
  const i = FEATURED.indexOf(book.slug);
  if (i === LAST && M.shelf > 0) {
    // the last featured book turns once, to face the reader, while the row gathers around it
    onShelf(book, out);
    if (M.shelf < 1) {
      onPanel(0, Q_REST, _hero);
      const e = smoother(0.04, 0.8, M.shelf);
      out.lean = lerp(1, out.lean, e);
      out.p.lerpVectors(_hero.p, out.p, e);
      out.q.slerpQuaternions(_hero.q, _q.copy(out.q), e); // copied: slerpQuaternions writes to out.q first
      out.s = lerp(_hero.s, out.s, e);
      out.on = true;
    }
    return;
  }
  const d = deckOffset(book.slug);
  if (d !== null) onPanel(d, Q_REST, out);
  else if (M.shelf > 0.28) onShelf(book, out);
}
