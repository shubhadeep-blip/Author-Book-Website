// ─── What the books are made of ─────────────────────────────────────────────
// Bookcloth, foil, laminated board and paper, as small seamless swatches drawn
// once and shared by every book, and the room whose windows shine on them.
import * as THREE from "three";

// ── noise that repeats without a seam ──
function noise(n: number, cell: number, seed: number): Float32Array {
  const g = Math.round(n / cell), grid = new Float32Array(g * g);
  let s = seed;
  for (let i = 0; i < grid.length; i++) { s = (s * 16807) % 2147483647; grid[i] = s / 2147483647; }
  const out = new Float32Array(n * n), ease = (t: number) => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y++) {
    const gy = y / cell, y0 = Math.floor(gy), fy = ease(gy - y0);
    for (let x = 0; x < n; x++) {
      const gx = x / cell, x0 = Math.floor(gx), fx = ease(gx - x0);
      const at = (i: number, j: number) => grid[((j + g) % g) * g + ((i + g) % g)];
      const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx, b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
      out[y * n + x] = a + (b - a) * fy;
    }
  }
  return out;
}

export const SWATCH = 512;
type Height = (x: number, y: number) => number; // 0 low … 1 high

function swatch(h: Height): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = SWATCH;
  const ctx = c.getContext("2d")!, im = ctx.createImageData(SWATCH, SWATCH);
  for (let y = 0, i = 0; y < SWATCH; y++) for (let x = 0; x < SWATCH; x++, i += 4) {
    im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.max(0, Math.min(255, Math.round(h(x, y) * 255)));
    im.data[i + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  return c;
}

const made = new Map<string, HTMLCanvasElement>();
const once = (k: string, make: () => HTMLCanvasElement) => made.get(k) ?? (made.set(k, make()), made.get(k)!);

/** Plain-woven bookcloth: threads over and under one another, none quite the same thickness. */
export const weave = () => once("weave", () => {
  const P = 8, n = SWATCH, slub = noise(n, 32, 11), fine = noise(n, 2, 5);
  // a slub runs along its own thread, so each thread keeps its number
  const warp = Array.from({ length: n / P }, (_, i) => 0.82 + 0.18 * Math.sin(i * 12.9898) ** 2);
  const weft = Array.from({ length: n / P }, (_, i) => 0.8 + 0.2 * Math.sin(i * 78.233) ** 2);
  return swatch((x, y) => {
    const i = Math.floor(x / P), j = Math.floor(y / P), u = (x % P) / P - 0.5 + 0.5 / P, v = (y % P) / P - 0.5 + 0.5 / P;
    const over = (i + j) % 2 === 0; // the upright thread is on top here
    const a = Math.sqrt(Math.max(0, 1 - (u * 2.05) ** 2)) * Math.cos(v * (over ? 1.5 : 2.6)) * warp[i];
    const b = Math.sqrt(Math.max(0, 1 - (v * 2.05) ** 2)) * Math.cos(u * (over ? 2.6 : 1.5)) * weft[j];
    const top = Math.max(over ? a : a * 0.62, over ? b * 0.62 : b);
    return 0.12 + 0.62 * top + 0.16 * (slub[y * n + x] - 0.5) + 0.2 * (fine[y * n + x] - 0.5) + 0.08;
  });
});

/** Film laid over a printed cover: almost flat, with the faint ripple that catches the light. */
export const film = () => once("film", () => {
  const n = SWATCH, a = noise(n, 16, 3), b = noise(n, 4, 9), c = noise(n, 128, 21);
  return swatch((x, y) => { const i = y * n + x; return 0.5 + 0.5 * (a[i] - 0.5) + 0.22 * (b[i] - 0.5) + 0.35 * (c[i] - 0.5); });
});

/** Uncoated book paper: matted fibres, a little cloudy when held to the light. */
export const pulp = () => once("pulp", () => {
  const n = SWATCH, cloud = noise(n, 32, 31), felt = noise(n, 4, 17), fine = noise(n, 2, 13);
  const c = swatch((x, y) => { const i = y * n + x; return 0.5 + 0.1 * (cloud[i] - 0.5) + 0.26 * (felt[i] - 0.5) + 0.42 * (fine[i] - 0.5); });
  const ctx = c.getContext("2d")!;
  let s = 77;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 900; i++) {
    const x = r() * n, y = r() * n, t = r() * 6.3, l = 4 + r() * 12, k = (r() - 0.5) * 6;
    ctx.strokeStyle = r() > 0.5 ? "rgba(255,255,255,0.13)" : "rgba(0,0,0,0.11)";
    for (const dx of [0, -n]) for (const dy of [0, -n]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y + dy);
      ctx.quadraticCurveTo(x + dx + (Math.cos(t) * l) / 2 - Math.sin(t) * k, y + dy + (Math.sin(t) * l) / 2 + Math.cos(t) * k, x + dx + Math.cos(t) * l, y + dy + Math.sin(t) * l);
      ctx.stroke();
    }
  }
  return c;
});

/** The edges of the leaves, pressed together. `rows` leaves to a swatch; no two are cut quite alike. */
const LEAVES = 64;
export const leaves = (kind: "map" | "bump") => once("leaves" + kind, () => {
  const n = SWATCH, wander = noise(n, 64, 41), dust = noise(n, 4, 43);
  const shade = Array.from({ length: LEAVES }, (_, i) => {
    const a = Math.abs(Math.sin(i * 127.1 + 3) * 43758.5453) % 1;
    return { tone: a, gap: i % 16 === 0 ? 0.62 : 0.16 + 0.24 * ((a * 7.3) % 1) }; // sewn in sixteens: a wider gap between two sections
  });
  const h: Height = (x, y) => {
    const i = y * n + x, at = ((y + (wander[i] - 0.5) * 5 + n) % n) / (n / LEAVES);
    const leaf = Math.floor(at) % LEAVES, f = at - Math.floor(at), { tone, gap } = shade[leaf];
    const line = Math.exp(-((f / 0.2) ** 2)) + Math.exp(-(((1 - f) / 0.12) ** 2));
    return kind === "bump"
      ? 0.55 + 0.35 * (tone - 0.5) - line * gap * 0.9 + 0.12 * (dust[i] - 0.5)
      : 1 - line * gap * 0.8 - 0.1 * tone - 0.05 * dust[i];
  };
  const c = swatch(h);
  if (kind === "map") {
    const ctx = c.getContext("2d")!;
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = "#FBF3E1";
    ctx.fillRect(0, 0, n, n);
  }
  return c;
});

// ── as textures ──
const shared = new Map<string, THREE.CanvasTexture>();
/** A swatch repeated `rx` × `ry` times over a surface. The picture itself is uploaded only once. */
export function repeat(kind: "weave" | "film" | "pulp" | "leaves" | "leavesBump", rx: number, ry: number): THREE.CanvasTexture {
  const key = `${kind}|${rx.toFixed(2)}|${ry.toFixed(2)}`;
  let t = shared.get(key);
  if (t) return t;
  const base = shared.get(kind);
  if (base) t = base.clone();
  else {
    t = new THREE.CanvasTexture(kind === "weave" ? weave() : kind === "film" ? film() : kind === "pulp" ? pulp() : leaves(kind === "leaves" ? "map" : "bump"));
    if (kind === "leaves") t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    shared.set(kind, t);
    t = t.clone();
  }
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  shared.set(key, t);
  return t;
}
/** One swatch covers this many scene units (a book is 11.3 tall). */
export const COVERS = { weave: 3.4, film: 1.9, pulp: 3.4, leaves: 1.7 };

// ── the room ──
/** A quiet reading room, seen only as it is reflected: a tall window on the left, a pale wall, a dark floor. */
export function readingRoom(gl: THREE.WebGLRenderer): THREE.Texture {
  const scene = new THREE.Scene();
  const glow = (color: string, power: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide });
  const add = (w: number, h: number, x: number, y: number, z: number, m: THREE.Material) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    o.position.set(x, y, z);
    o.lookAt(0, 0, 0);
    scene.add(o);
  };
  const box = new THREE.Mesh(new THREE.BoxGeometry(30, 20, 30), ["#8f8a82", "#a7a29a", "#cfcbc3", "#a89f92", "#827d76", "#6f6a64"].map((c) => {
    const m = glow(c, 0.62);
    m.side = THREE.BackSide;
    return m;
  }));
  scene.add(box);
  // four tall panes, with the bars between them
  const pane = glow("#fff6e6", 9);
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) add(3.1, 4.6, -12 + i * 3.6 * 0.72, 1.4 + j * 5, 7.5 + i * 3.6 * 0.72, pane);
  add(9, 3, 11, 6, 9, glow("#dfe8ff", 1.7)); // light coming back off a far wall
  add(12, 4, 0, 9, -3, glow("#ffffff", 1.5)); // and off the ceiling
  const pm = new THREE.PMREMGenerator(gl);
  const rt = pm.fromScene(scene, 0.025);
  pm.dispose();
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: THREE.Material) => m.dispose());
  });
  return rt.texture;
}
