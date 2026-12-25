// ─── How the books are bound ────────────────────────────────────────────────
// The shapes: boards with worn-in edges and a pressed joint, a rounded or a flat
// spine, a block of pages with a hollowed fore-edge, and the leaf that turns.
import * as THREE from "three";
import { thickness, type Book } from "./site.config";
import { BOOK_H as H, BOOK_W as W, clamp01, lerp } from "./stageState";
import { smoother } from "./motion";

export interface Make {
  hard: boolean;
  T: number; // the whole book
  B: number; // one board, or one card cover
  block: number; // the pages between them
  inset: number; // pages start this far from the spine
  pw: number; // a page
  ph: number;
  hollow: number; // how far the fore-edge curves in
}
export function makeOf(book: Book): Make {
  const hard = book.binding === "hardcover", T = thickness(book), B = hard ? 0.12 : 0.035;
  return hard
    ? { hard, T, B, block: T - 2 * B, inset: 0.1, pw: W - 0.1 - 0.17, ph: H - 0.28, hollow: 0.07 + 0.04 * T }
    : { hard, T, B, block: T - 2 * B, inset: 0.05, pw: W - 0.05 - 0.012, ph: H - 0.024, hollow: 0 };
}

// ── boards and spines ──
interface Slab {
  w: number;
  h: number;
  t: number; // thickness
  r: number; // how far the edges are rounded over
  out: 1 | -1; // which way the outside faces along z
  joint?: { at: number; wide: number; deep: number }; // pressed line beside the spine, from the left
  arch?: number; // a rounded spine
  lift?: number; // the free edge of a card cover never lies quite flat
  both?: boolean; // round the left edge as well
}
const EDGE = 5;
/** A thin slab with soft edges. Material 0 covers the outside and wraps the edges; material 1 is the inside. */
export function slab({ w, h, t, r, out, joint, arch = 0, lift = 0, both = false }: Slab): THREE.BufferGeometry {
  const N = 3; // squarer than a circle: board, not a cushion
  const bow = (k: number) => Math.sin((k * Math.PI) / 2) ** (2 / N); // 0 flat … 1 the very edge
  type At = { p: number; e: number }; // where, and how far into the edge
  const line = (len: number, start: boolean, inner: number[]): At[] => {
    const a: At[] = [];
    for (let k = EDGE; start && k > 0; k--) a.push({ p: -len / 2 + r * (1 - bow(k / EDGE)), e: -bow(k / EDGE) });
    a.push({ p: -len / 2 + (start ? r : 0), e: 0 });
    for (const v of inner) a.push({ p: v, e: 0 });
    for (let k = 0; k <= EDGE; k++) a.push({ p: len / 2 - r * (1 - bow(k / EDGE)), e: bow(k / EDGE) });
    return a;
  };
  const inner: number[] = [];
  if (joint) for (let k = -6; k <= 6; k++) inner.push(-w / 2 + joint.at + (k / 6) * joint.wide);
  if (arch) for (let k = 1; k < 16; k++) inner.push(-w / 2 + r + ((w - 2 * r) * k) / 16);
  else for (const f of [0.3, 0.5, 0.7, 0.85]) inner.push(-w / 2 + w * f);
  const xs = line(w, both, inner), ys = line(h, true, [-h / 4, 0, h / 4]);

  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const g = new THREE.BufferGeometry();
  for (const side of [1, -1] as const) {
    const o = pos.length / 3, from = idx.length;
    for (const y of ys) for (const x of xs) {
      let ex = Math.abs(x.e), ey = Math.abs(y.e), px = x.p, py = y.p;
      if (ex && ey) { // a corner: the two roundings meet in a quarter circle
        const a = ex * Math.sqrt(1 - (ey * ey) / 2), b = ey * Math.sqrt(1 - (ex * ex) / 2);
        px -= Math.sign(x.e) * (ex - a) * r;
        py -= Math.sign(y.e) * (ey - b) * r;
        ex = a; ey = b;
      }
      const e = Math.min(1, Math.hypot(ex, ey));
      let z = side * (t / 2) * (1 - e ** N) ** (1 / N);
      if (side === 1 && joint) {
        const d = (px + w / 2 - joint.at) / joint.wide;
        if (Math.abs(d) < 1) z -= joint.deep * (0.5 + 0.5 * Math.cos(d * Math.PI));
      }
      z += arch * (1 - ((2 * px) / w) ** 2) + lift * clamp01((px + w / 2) / w) ** 3;
      pos.push(px, py, z * out);
      const u = px / w + 0.5;
      uv.push((side === 1) === (out === 1) ? u : 1 - u, py / h + 0.5);
    }
    const nx = xs.length, flip = (side === 1) !== (out === 1);
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = o + j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      if (flip) idx.push(a, d, b, a, c, d);
      else idx.push(a, b, d, a, d, c);
    }
    g.addGroup(from, idx.length - from, side === 1 ? 0 : 1);
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export const boards = (m: Make) => {
  const joint = m.hard ? { at: 0.38, wide: 0.24, deep: 0.075 } : { at: 0.36, wide: 0.05, deep: 0.012 };
  const r = m.hard ? 0.06 : 0.017;
  return {
    front: slab({ w: W, h: H, t: m.B, r, out: 1, joint, lift: m.hard ? 0 : 0.035, both: true }),
    back: slab({ w: W, h: H, t: m.B, r, out: -1, joint, both: true }),
    spine: slab({ w: m.T + (m.hard ? 0.02 : 0), h: H, t: m.B, r, out: 1, arch: m.hard ? 0.1 + 0.05 * m.T : 0.012, both: true }),
  };
};

// ── the pages ──
const NU = 32; // segments across a page
const NW = 8; // and through the block

/** Height of a stack of pages at distance u from the gutter. o: 0 closed (flat) … 1 open (curved). */
export function stackZ(u: number, t: number, valley: number, o: number) {
  if (o <= 0) return t;
  const bulge = 0.2 * Math.exp(-(((u - 1.5) / 1.5) ** 2)) * Math.min(1, t);
  return lerp(t, valley + (t + bulge - valley) * (1 - Math.exp(-u / 0.42)), o);
}
const fan = (t: number, o: number, pw: number) => 1 - (0.32 * t * o) / pw; // upper pages sit further in
/** Light has a harder time reaching the gutter of an open book. */
const gutter = (u: number, o: number) => 1 - o * (0.42 * Math.exp(-u / 0.34) + 0.13 * Math.exp(-u / 1.5));

/** One block of pages: a curved top sheet and three cut edges. `dir` 1 faces +z, -1 faces -z. */
export class Stack {
  top = new THREE.BufferGeometry();
  edges = new THREE.BufferGeometry();
  private key = "";
  constructor(private dir: 1 | -1, private m: Make) {
    const n = NU + 1, k = NW + 1;
    const uv: number[] = [], idx: number[] = [];
    for (let i = 0; i < n; i++) {
      const u = dir === 1 ? i / NU : 1 - i / NU;
      uv.push(u, 0, u, 1);
      if (i < NU) {
        const a = i * 2;
        if (dir === 1) idx.push(a, a + 2, a + 3, a, a + 3, a + 1);
        else idx.push(a, a + 3, a + 2, a, a + 1, a + 3);
      }
    }
    this.top.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3));
    this.top.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 2 * 3).fill(1), 3));
    this.top.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    this.top.setIndex(idx);

    const e: number[] = [], ei: number[] = [];
    for (let side = 0; side < 2; side++) {
      const o = side * n * k;
      for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
        e.push((i / NU) * m.pw, j / NW);
        if (i < NU && j < NW) { const a = o + i * k + j; ei.push(a, a + k, a + k + 1, a, a + k + 1, a + 1); }
      }
    }
    const f = 2 * n * k;
    for (let s = 0; s < 2; s++) for (let j = 0; j < k; j++) {
      e.push(s * m.ph, j / NW);
      if (!s && j < NW) { const a = f + j; ei.push(a, a + k, a + k + 1, a, a + k + 1, a + 1); }
    }
    this.edges.setAttribute("position", new THREE.BufferAttribute(new Float32Array((2 * n * k + 2 * k) * 3), 3));
    this.edges.setAttribute("uv", new THREE.Float32BufferAttribute(e, 2));
    this.edges.setIndex(ei);
  }
  update(t: number, valley: number, o: number) {
    const key = `${t.toFixed(4)}|${valley.toFixed(4)}|${o.toFixed(4)}`;
    if (key === this.key) return;
    this.key = key;
    const { m, dir } = this;
    const p = this.top.attributes.position as THREE.BufferAttribute, c = this.top.attributes.color as THREE.BufferAttribute;
    const e = this.edges.attributes.position as THREE.BufferAttribute, uv = this.edges.attributes.uv as THREE.BufferAttribute;
    const n = NU + 1, k = NW + 1, h = m.ph / 2, tight = fan(t, o, m.pw);
    // the fore-edge of a rounded book is hollow, across both stacks together
    const reach = (w: number) => {
      const d = (w * t) / m.block;
      return lerp(1, tight, w) - ((1 - o) * m.hollow * (1 - (2 * d - 1) ** 2)) / m.pw;
    };
    const top = reach(1);
    for (let i = 0; i < n; i++) {
      const u = (i / NU) * m.pw, z = stackZ(u, t, valley, o), g = gutter(u, o);
      p.setXYZ(i * 2, u * top, -h, dir * z);
      p.setXYZ(i * 2 + 1, u * top, h, dir * z);
      c.setXYZ(i * 2, g, g, g);
      c.setXYZ(i * 2 + 1, g, g, g);
      for (let j = 0; j < k; j++) {
        const w = j / NW, x = u * reach(w);
        for (let side = 0; side < 2; side++) {
          const at = side * n * k + i * k + j;
          e.setXYZ(at, x, side ? h : -h, dir * z * w);
          uv.setY(at, w * t);
        }
      }
    }
    const zEnd = stackZ(m.pw, t, valley, o);
    for (let j = 0; j < k; j++) for (let s = 0; s < 2; s++) {
      const w = j / NW, at = 2 * n * k + s * k + j;
      e.setXYZ(at, m.pw * reach(w), s ? h : -h, dir * zEnd * w);
      uv.setY(at, w * t);
    }
    p.needsUpdate = c.needsUpdate = e.needsUpdate = uv.needsUpdate = true;
    for (const x of [this.top, this.edges]) { x.computeVertexNormals(); x.computeBoundingSphere(); }
  }
  dispose() {
    this.top.dispose();
    this.edges.dispose();
  }
}

/** The page in mid-air while turning. */
export class Leaf {
  geo = new THREE.BufferGeometry();
  constructor(private m: Make) {
    const uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= NU; i++) {
      uv.push(i / NU, 0, i / NU, 1);
      if (i < NU) idx.push(i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1);
    }
    this.geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array((NU + 1) * 6), 3));
    this.geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array((NU + 1) * 6).fill(1), 3));
    this.geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    this.geo.setIndex(idx);
  }
  /** p: 0 lying on the right-hand stack … 1 on the left. */
  update(p: number, tl: number, tr: number, valley: number) {
    const { m } = this;
    const pos = this.geo.attributes.position as THREE.BufferAttribute, col = this.geo.attributes.color as THREE.BufferAttribute;
    const du = m.pw / NU, h = m.ph / 2;
    const wr = 1 - smoother(0, 0.3, p), wl = smoother(0.7, 1, p), down = Math.max(wr, wl);
    // the corner under the finger goes ahead of the other one
    const lag = 0.055 * Math.sin(Math.PI * p);
    for (const [row, y] of [[0, -h], [1, h]] as const) {
      const q = clamp01(p + (row ? -lag : lag));
      let x = 0, z = 0;
      for (let i = 0; i <= NU; i++) {
        const u = i * du, s = u / m.pw;
        // the outer edge is lifted first and the rest of the page follows
        const a = Math.PI * smoother(0, 1, clamp01(q * 1.5 - 0.5 * (1 - s)));
        if (i) {
          x += Math.cos(a) * du;
          z += Math.sin(a) * du;
        }
        const rx = u * fan(tr, 1, m.pw), rz = stackZ(u, tr, valley, 1);
        const lx = -u * fan(tl, 1, m.pw), lz = stackZ(u, tl, valley, 1);
        pos.setXYZ(i * 2 + row, x * (1 - wr - wl) + rx * wr + lx * wl, y, (valley + z) * (1 - wr - wl) + rz * wr + lz * wl + 0.018);
        const g = gutter(u, 0.35 + 0.65 * down);
        col.setXYZ(i * 2 + row, g, g, g);
      }
    }
    pos.needsUpdate = col.needsUpdate = true;
    this.geo.computeVertexNormals();
    this.geo.computeBoundingSphere();
  }
}

/** The little striped band sewn at the head and tail of a hardcover. */
export function headband(m: Make): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(0.07, 0.07, m.block, 10, 1);
  g.rotateX(Math.PI / 2);
  return g;
}
