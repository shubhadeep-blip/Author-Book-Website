// ─── Where each book belongs ────────────────────────────────────────────────
// Every book asks the same function for its place on every frame.
import * as THREE from "three";
import { BOOKS, FEATURED, SET, bookBySlug, thickness, type Book } from "./site.config";
import { S, BOOK_H, BOOK_W, CAM_Z, VIEW_H, clamp01, isNarrow, lerp } from "./stageState";
import {
  DECK, LAST, M, Q_COVER, Q_REST, Q_SPINE, Q_VIEW_BACK, Q_VIEW_SPINE,
  damp, deckOffset, heroPose, sideOf, smoother, type Damped,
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
/** On its own page a book turns as the page is scrolled: its front, its back, its spine. */
const SIDES = [Q_REST, Q_VIEW_BACK, Q_VIEW_SPINE];
const _side = new THREE.Quaternion();
const sideQ = (side: number) => {
  const i = side < 1 ? 0 : 1;
  return _side.slerpQuaternions(SIDES[i], SIDES[i + 1], clamp01(side - i));
};
/** While it turns, the words stand to either side of it instead of below: it comes to the middle of the window, a little nearer. */
function toMiddle(slug: string, side: number, out: Pose) {
  const { top, height } = DECK.rect, room = DECK.room, k = clamp01(side);
  if (!k) return;
  const tall = Math.min(height * TURNED.h, room.width * TURNED.w) * lerp(1, 0.95, clamp01(side - 1)); // edge-on it comes nearer, and must still fit
  out.s = lerp(out.s, (tall * unit()) / BOOK_H, k);
  out.p.y += (worldY(top + height * 0.5) - worldY(middle(room.top, room.height) + (DECK.drop.get(slug) ?? 0))) * k;
}
/** How tall it is then, as shares of the window: as `--book` in the stylesheet. */
const TURNED = { h: 0.68, w: 0.42 };

/** How tall a book stands in its part of a poster, in px. */
export const bookPx = (width: number, height: number) => Math.min(height * 0.94, width * 1.12);
/** How far down that part its middle is: a little low, since the title stands above it. */
const middle = (top: number, height: number) => top + height * 0.52;
/**
 * The outline of a book at rest on its poster, so that a title can be set against it. In px, across
 * from the middle of the window and down from its top: `top` is its upper edge at some place across,
 * `left` and `right` how far it reaches to either side at some height; Infinity where it is not.
 */
export function outlineAt(book: Book, window: { width: number; height: number }, room: { top: number; height: number }) {
  const u = VIEW_H / window.height, s = (bookPx(window.width, room.height) * u) / BOOK_H, y = (window.height / 2 - middle(room.top, room.height)) * u;
  const corners = [-1, 1].flatMap((i) => [-1, 1].flatMap((j) => [-1, 1].map((k) => {
    const at = new THREE.Vector3((i * BOOK_W) / 2, (j * BOOK_H) / 2, (k * thickness(book)) / 2).applyQuaternion(Q_REST).multiplyScalar(s), near = depthFix(at.z);
    return { x: at.x / near / u, y: window.height / 2 - (y + at.y) / near / u };
  })));
  /** Of every line from corner to corner that passes `at`, the one that lies furthest that way. */
  const edge = (along: "x" | "y", at: number, way: 1 | -1) => {
    const over = along === "x" ? "y" : "x";
    let far = Infinity * -way;
    corners.forEach((a) => corners.forEach((b) => {
      if (a[along] < b[along] && a[along] <= at && at <= b[along]) far = way * Math.max(way * far, way * lerp(a[over], b[over], (at - a[along]) / (b[along] - a[along])));
    }));
    return far;
  };
  return { top: (x: number) => edge("x", x, -1), left: (y: number) => -edge("y", y, -1), right: (y: number) => edge("y", y, 1) };
}
function heroScale() {
  const { width, height } = DECK.room;
  return (bookPx(width, height) * unit()) / BOOK_H;
}

/**
 * `d` panels away from rest. The same for every book, but for its `drop`. It travels a little less than its poster,
 * so it seems nearer and is in view for longer, but never so little that it shows at the foot of
 * the poster before its own.
 */
function onPanel(slug: string, d: number, rest: THREE.Quaternion, out: Pose) {
  const { left, top, width, height } = DECK.room, { top: from, height: tall } = DECK.rect;
  const e = d - heroPose(d, rest, out.q);
  const at = middle(top, height) + (DECK.drop.get(slug) ?? 0), clear = bookPx(width, height) * 0.62;
  out.s = heroScale();
  out.p.set(worldX(left + width / 2), worldY(at + e * (e > 0 ? from + tall + clear - at : at - from + clear)), 0);
  out.lean = 1;
  out.on = true;
}

// ── on the shelf ──
interface Slot { rel: number; x: Damped; turn: Damped; pull: Damped; push: Damped; sink: number; moving: boolean; wait: number; seen: number }
const slots = new Map<string, Slot>();
const ROOM_GAP = 2.3; // extra space between two groups on the shelf
const SPINE_Z = -3.4; // spines stand a little behind the book that faces out
const shelf = {
  s: 1, y: 0,
  edge: 1, // where the row begins beside the book that faces out
};

const depthFix = (z: number) => (CAM_Z - z) / CAM_Z; // keep screen position at another depth

/** A book `thick` through, face on and exactly over a cover that lies in the window: the last one of the opening. */
export function placeCover({ x, y, tall }: { x: number; y: number; tall: number }, thick: number, out: Pose) {
  const high = tall * unit(), from = DECK.stage?.getBoundingClientRect().top ?? 0;
  out.s = (high * CAM_Z) / (BOOK_H * CAM_Z + (high * thick) / 2); // its face is nearer than its middle, and so looks larger
  const near = depthFix((out.s * thick) / 2);
  out.p.set(worldX(x) * near, worldY(y - from) * near, 0);
  out.q.copy(Q_COVER);
  out.on = true;
}

/** Advance the shelf's own movement (choosing, re-arranging) by one frame. */
export function shelfTick() {
  playTick(M.dt);
  playTurn(STACK, 0.35, _q);
  LEAN.copy(_q).multiply(Q_STACK);
  const order = S.order.length ? S.order : BOOKS.map((b) => b.slug);
  const n = order.length;
  const half = Math.floor(n / 2);
  const sel = Math.max(0, order.indexOf(S.selected));
  const { top, height, under } = DECK.shelf;
  const room = height - under - (isNarrow() ? 28 : 40); // clear of the shelf's caption
  const upright = S.size.w < S.size.h && S.size.w <= 1100; // a phone or a tablet: the row begins nearer, so that a spine shows on either side
  const hPx = Math.min(room, S.size.h * 0.56, S.size.w * (upright ? 0.57 : 0.62) * (BOOK_H / BOOK_W)); // and with air around it
  shelf.s = (hPx * unit()) / BOOK_H;
  shelf.y = worldY(top + room * 0.52);

  const face = CAM_Z / (CAM_Z - SPINE_Z);

  shelf.edge = (BOOK_W / 2 + (upright ? 1.05 : 2.5)) * shelf.s;

  const place = new Map<string, { x: number; rel: number }>([[order[sel], { x: 0, rel: 0 }]]);
  for (const dir of [1, -1] as const) {
    let edge = shelf.edge;
    for (let k = 1; k <= (dir === 1 ? n - 1 - half : half); k++) {
      const at = (sel + dir * k + n) % n, slug = order[at];
      if (S.groups[at] !== S.groups[(at - dir + n) % n]) edge += (upright ? 0.55 : ROOM_GAP) * shelf.s;
      const t = thickness(bookBySlug(slug)) * shelf.s * face;
      place.set(slug, { x: dir * (edge + t / 2), rel: dir * k });
      edge += t + 0.85 * shelf.s;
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
  const { left, top, width, height } = DECK.room;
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

/** How large the pile is and how high its middle lies, in a part of a window that is `tall` px high. */
function pile(width: number, top: number, height: number, tall: number) {
  const u = VIEW_H / tall;
  const extra = S.slipcase ? 0.36 : 0;
  const total = S.cart.reduce((a, slug) => a + thickness(bookBySlug(slug)) + AIR, 0) + extra;
  const s = Math.min((width * u * 0.7) / BOOK_H, (height * u * 0.66) / (total + 2.4), 1.05);
  const near = depthFix((BOOK_W / 2) * s); // centred by the spines, which are nearest
  return { s, total, near, y: (tall / 2 - top - height * (isNarrow() ? 0.6 : 0.68)) * u * near }; // low, so the word behind it can be read
}
function stack() {
  const { left, top, width, height } = DECK.room;
  const { s, total, near, y } = pile(width, top, height, S.size.h);
  return { s, total, x: worldX(left + width / 2) * near, y };
}
/** Where the top of the pile lies once it has settled, in px from the top of the window: the word behind it is set against this. */
export function pileTop(window: { width: number; height: number }, room: { top: number; height: number }) {
  const { s, total, y } = pile(window.width, room.top, room.height, window.height);
  const at = _p.set(0, total / 2, -BOOK_W / 2).applyQuaternion(Q_STACK).multiplyScalar(s);
  return window.height / 2 - ((y + at.y) / depthFix(at.z)) * (window.height / VIEW_H);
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
    const side = sideOf(book.slug);
    onPanel(book.slug, d, sideQ(side), out);
    toMiddle(book.slug, side, out);
    return;
  }
  // home
  const i = FEATURED.indexOf(book.slug);
  if (i === LAST && M.shelf > 0) {
    // the last featured book turns once, to face the reader, while the row gathers around it
    onShelf(book, out);
    if (M.shelf < 1) {
      onPanel(book.slug, 0, Q_REST, _hero);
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
  if (d !== null) onPanel(book.slug, d, Q_REST, out);
  else if (M.shelf > 0.28) onShelf(book, out);
}
