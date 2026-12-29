import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { heft, type Book } from "../site.config";
import {
  PageSurface, SPREADS, backFoil, backTexture, bandTexture, coverTexture, endpaperTexture, printedSpine, spineFoil, spineTexture,
} from "../textures";
import { Leaf, Stack, boards, headband, makeOf } from "../binding";
import { COVERS, repeat } from "../matter";
import { S, BOOK_H as H, BOOK_W as W, VIEW_H, clamp01, lerp } from "../stageState";
import { M, Q_ENTER, RATE, follow, smoother } from "../motion";
import { opening } from "../opening";
import { sound } from "../audio";
import { makePose, placeBook, placeCover } from "../poses";
import { ease, lifted, playTurn } from "../play";

const OPEN_S = 1.15; // seconds to open or close
const TURN_S = 0.95; // seconds to turn a page

const _q = new THREE.Quaternion();
/** Fallback paper for closed books. */
const paper = new THREE.MeshStandardMaterial({ color: "#EFE8D8", roughness: 0.95, vertexColors: true });

// ── surfaces, each at its true size on something w × h ──
const film = (map: THREE.Texture, w: number, h: number) => new THREE.MeshStandardMaterial({
  map, roughness: 0.32, bumpMap: repeat("film", w / COVERS.film, h / COVERS.film), bumpScale: 0.07,
});
const cloth = (map: THREE.Texture, foil: THREE.Texture, w: number, h: number) => new THREE.MeshStandardMaterial({
  map, roughnessMap: foil, metalnessMap: foil, roughness: 1, metalness: 1,
  bumpMap: repeat("weave", w / COVERS.weave, h / COVERS.weave), bumpScale: 2.4,
});
const leafOf = (map: THREE.Texture, w: number, h: number) => new THREE.MeshStandardMaterial({
  map, roughness: 0.94, bumpMap: repeat("pulp", w / COVERS.pulp, h / COVERS.pulp), bumpScale: 0.8,
});

export default function BookModel({ book }: { book: Book }) {
  const make = useMemo(() => makeOf(book), [book]);
  const { T, B, block, inset: INSET, ph: PAGE_H, pw: PAGE_W, hard } = make;

  const root = useRef<THREE.Group>(null!);
  const body = useRef<THREE.Group>(null!);
  const spine = useRef<THREE.Group>(null!);
  const front = useRef<THREE.Group>(null!);
  const right = useRef<THREE.Group>(null!);
  const left = useRef<THREE.Group>(null!);
  const leafG = useRef<THREE.Group>(null!);
  const ribbon = useRef<THREE.Mesh>(null!);
  const bands = useRef<THREE.Group>(null!);
  const rightTop = useRef<THREE.Mesh>(null!);
  const leftTop = useRef<THREE.Mesh>(null!);
  const leafA = useRef<THREE.Mesh>(null!);
  const leafB = useRef<THREE.Mesh>(null!);

  const parts = useMemo(() => {
    const end = leafOf(endpaperTexture(book), W, H);
    const every = 1 / COVERS.leaves; // the edges of the block are measured in scene units already
    return {
      shape: boards(make),
      band: headband(make),
      front: [film(coverTexture(book), W, H), end],
      back: [hard ? cloth(backTexture(book), backFoil(book), W, H) : film(backTexture(book), W, H), end],
      spine: [hard && !printedSpine(book) ? cloth(spineTexture(book), spineFoil(book), T, H) : film(spineTexture(book), T, H), end],
      block: new THREE.MeshStandardMaterial({
        map: repeat("leaves", every, every), bumpMap: repeat("leavesBump", every, every), bumpScale: 2.2, roughness: 0.95, side: THREE.DoubleSide,
      }),
      thread: hard ? new THREE.MeshStandardMaterial({ map: bandTexture(book), roughness: 0.8 }) : paper,
      ribbon: new THREE.MeshStandardMaterial({ color: book.foil, roughness: 0.55, side: THREE.DoubleSide }),
      rs: new Stack(1, make),
      ls: new Stack(-1, make),
      leaf: new Leaf(make),
    };
  }, [book, make, T, hard]);
  useEffect(() => () => {
    for (const g of [parts.rs, parts.ls, parts.leaf.geo, parts.band, ...Object.values(parts.shape)]) g.dispose();
  }, [parts]);

  // printed pages exist only for a book that has been opened
  const pages = useRef<null | { r: PageSurface; l: PageSurface; a: PageSurface; b: PageSurface; mats: THREE.MeshStandardMaterial[] }>(null);
  const printPages = () => {
    if (pages.current) return pages.current;
    const [r, l, a, b] = Array.from({ length: 4 }, () => new PageSurface());
    const mats = [r, l, a, b].map((s) => leafOf(s.texture, PAGE_W, PAGE_H));
    for (const m of mats) m.vertexColors = true; // the shade in the gutter
    mats[3].side = THREE.BackSide; // seen from behind, so it is printed the other way round
    b.texture.wrapS = THREE.RepeatWrapping;
    b.texture.repeat.x = -1;
    rightTop.current.material = mats[0];
    leftTop.current.material = mats[1];
    leafA.current.material = mats[2];
    leafB.current.material = mats[3];
    return (pages.current = { r, l, a, b, mats });
  };
  useEffect(() => () => {
    pages.current?.mats.forEach((m) => m.dispose());
    if (pages.current) for (const s of [pages.current.r, pages.current.l, pages.current.a, pages.current.b]) s.dispose();
    pages.current = null;
  }, []);

  const st = useRef({
    landed: -1, // the change of view in which it came to lie on the stack
    nav: -1, from: makePose(), to: makePose(), at: makePose(), started: false, age: 0,
    open: 0, // 0..1, linear in time
    spread: 0, next: 0, turn: -1, dir: 1, // turn: -1 idle, else 0..1
    share: 0.06, // share of the pages lying on the left
  }).current;

  useFrame(() => {
    if (!S.ready.has(book.slug)) return;
    const g = root.current;
    const { to, from } = st;
    const dt = M.dt;
    if (!S.live) { // the opening still covers it: drawn where it is going to stand, so that nothing has to be made ready once it is seen
      placeBook(book, to);
      g.position.copy(to.p);
      g.quaternion.copy(to.q);
      g.scale.setScalar(to.s);
      g.visible = to.on;
      return;
    }

    // ── place ──
    if (opening.place && book.slug === S.front) { // it takes the place of the opening's last cover, and goes on from there
      placeCover(opening.place, T, st.at);
      opening.place = null;
      st.started = g.visible = true;
    }
    if (st.nav !== S.nav) {
      st.nav = S.nav;
      from.on = st.started && g.visible;
      from.p.copy(st.at.p);
      from.q.copy(st.at.q);
      from.s = st.at.s;
    }
    placeBook(book, to);
    st.age += dt;
    // the first appearance counts as a change of view too
    const k = S.reduced ? 1 : Math.min(M.navK, smoother(0, 1, st.age / 1.15));
    const at = S.mode === "cart" ? S.cart.indexOf(book.slug) : 0;
    let down = k > 0.95; // it lies where it is to lie
    if (k < 1) {
      if (!to.on && from.on) {
        // no place in this view: sink away
        to.p.set(from.p.x, -VIEW_H * 1.35, from.p.z);
        to.q.copy(from.q);
        to.s = from.s;
        to.on = true;
        to.p.lerpVectors(from.p, to.p, k);
      } else if (to.on) {
        if (from.on) {
          to.p.lerpVectors(from.p, to.p, k);
          to.q.slerpQuaternions(from.q, _q.copy(to.q), k); // copied: slerpQuaternions writes to to.q first
          to.s = lerp(from.s, to.s, k);
        } else {
          // new to this view: rise into place, or drop onto the stack
          if (S.mode === "detail" || (S.mode === "home" && M.shelf < 0.4)) to.q.slerpQuaternions(Q_ENTER, _q.copy(to.q), k);
          const kk = S.mode === "cart" ? smoother(0, 1, clamp01(M.navK * 1.6 - 0.6 * (at / Math.max(1, S.cart.length)))) : k;
          down = kk > 0.965;
          to.p.y = lerp(to.p.y + (S.mode === "cart" ? VIEW_H * 1.1 : -VIEW_H * 1.1), to.p.y, kk);
        }
      }
    }
    if (S.mode === "cart" && to.on && down && st.landed !== S.nav) { // heard once; those that come together from the shelf, one after the other
      if (st.started && !S.reduced) sound.laid(heft(book), 0.8, from.on ? 0.07 * at : 0);
      st.landed = S.nav;
    }
    if (to.on) {
      const { at } = st; // the pose without any play
      at.p.copy(to.p);
      at.s = to.s;
      if (g.visible && st.started && !(to.rigid && k >= 1)) at.q.slerp(to.q, S.reduced ? 1 : follow(RATE.rotation * (k < 1 ? 1.6 : 1), dt));
      else at.q.copy(to.q);
      at.lean = g.visible ? ease(at.lean, to.lean, dt) : to.lean;
      // laid over it: the lean towards the cursor, and the hand
      const up = lifted(book.slug);
      g.position.copy(at.p);
      g.position.z += up * 0.9 * at.s;
      g.scale.setScalar(at.s * (1 + up * 0.015));
      g.quaternion.copy(playTurn(book.slug, at.lean, _q)).multiply(at.q);
    }
    g.visible = to.on;
    st.started = true;

    // ── open ──
    const isOpen = S.mode === "open" && S.slug === book.slug;
    st.open = clamp01(st.open + ((isOpen ? 1 : -1) * dt) / (S.reduced ? 0.01 : OPEN_S));
    if (!g.visible) st.open = isOpen ? st.open : 0;
    const o = smoother(0, 1, st.open);

    const want = isOpen ? Math.min(SPREADS - 1, Math.max(0, (S.page - 1) >> 1)) : st.next;
    if (isOpen && st.open < 0.25 && st.turn < 0) st.spread = st.next = want; // open straight at the page
    if (want !== st.next && st.turn < 0) {
      st.dir = want > st.next ? 1 : -1;
      st.spread = st.next;
      st.next = want;
      st.turn = 0;
      if (isOpen) sound.page(st.dir); // here, and not where it was asked for: pressed twice, the second leaf waits for the first
    }
    if (st.turn >= 0) {
      st.turn += S.reduced ? 1 : dt / TURN_S;
      if (st.turn >= 1) { st.turn = -1; st.spread = st.next; }
    }
    const turning = st.turn >= 0;
    const lo = Math.min(st.spread, st.next), hi = Math.max(st.spread, st.next);

    if (st.open > 0) {
      const ps = printPages();
      const paint = (s: PageSurface, i: number) => {
        const strokes = isOpen ? (S.drawing ? [...S.strokes, S.drawing] : S.strokes) : [];
        s.paint(book, i, S.slug === book.slug ? S.inscription : "", strokes, S.strokesTick);
      };
      paint(ps.l, (turning ? lo : st.next) * 2);
      paint(ps.r, (turning ? hi : st.next) * 2 + 1);
      if (turning) { paint(ps.a, lo * 2 + 1); paint(ps.b, hi * 2); }
    }

    // ── the parts ──
    st.share += (0.05 + 0.45 * (st.next / Math.max(1, SPREADS - 1)) - st.share) * follow(3.2, dt);
    const tl = block * st.share, tr = block - tl;
    const valley = 0.3 * Math.max(tl, tr);
    parts.rs.update(tr, valley, o);
    parts.ls.update(tl, valley, o);

    const phi = lerp(Math.PI / 2, Math.PI, o); // spine: upright → flat on the table
    const alpha = Math.PI * o; // front board: closed → laid open
    body.current.position.x = o * (W / 2 + T / 2); // keep the gutter in the middle
    spine.current.rotation.y = -phi;
    front.current.position.set(-W / 2 + T * Math.cos(phi), 0, -T / 2 + T * Math.sin(phi));
    front.current.rotation.y = -alpha;
    const gap = INSET * (1 - o) - 0.014 * o; // lying open, the two halves meet in the gutter
    right.current.position.x = -W / 2 + gap - (o * T) / 2;
    left.current.position.x = gap - (o * T) / 2;

    leafG.current.visible = turning && o > 0.98;
    if (leafG.current.visible) {
      const e = smoother(-0.08, 1.04, st.turn);
      parts.leaf.update(st.dir > 0 ? e : 1 - e, tl, tr, valley);
    }
    bands.current.visible = hard && o < 0.01;
    ribbon.current.visible = S.mode !== "home" && (S.bookmark[book.slug] ?? 1) > 1; // none hang from the shelf
  });

  return (
    <group ref={root} userData={{ slug: book.slug }} visible={false}>
      <group ref={body}>
        <mesh position={[0, 0, -T / 2 + B / 2]} geometry={parts.shape.back} material={parts.back} castShadow receiveShadow />
        <group ref={spine} position={[-W / 2, 0, -T / 2]}>
          <mesh position={[T / 2, 0, 0]} geometry={parts.shape.spine} material={parts.spine} castShadow receiveShadow />
        </group>
        <group ref={bands}>
          {[1, -1].map((end) => (
            <mesh key={end} position={[-W / 2 + INSET + 0.05, end * (PAGE_H / 2 + 0.02), 0]} geometry={parts.band} material={parts.thread} receiveShadow />
          ))}
        </group>
        <group ref={right} position={[-W / 2 + INSET, 0, -T / 2 + B]}>
          <mesh ref={rightTop} geometry={parts.rs.top} material={paper} receiveShadow userData={{ page: "r" }} />
          <mesh geometry={parts.rs.edges} material={parts.block} castShadow receiveShadow />
        </group>
        <group ref={front}>
          <mesh position={[W / 2, 0, -B / 2]} geometry={parts.shape.front} material={parts.front} castShadow receiveShadow />
          <group ref={left} position={[INSET, 0, -B]}>
            <mesh ref={leftTop} geometry={parts.ls.top} material={paper} receiveShadow userData={{ page: "l" }} />
            <mesh geometry={parts.ls.edges} material={parts.block} castShadow receiveShadow />
          </group>
        </group>
        <group ref={leafG} position={[-W / 2 - T / 2, 0, -T / 2 + B]} visible={false}>
          <mesh ref={leafA} geometry={parts.leaf.geo} material={paper} castShadow receiveShadow />
          <mesh ref={leafB} geometry={parts.leaf.geo} material={paper} receiveShadow />
        </group>
        <mesh ref={ribbon} position={[-W / 2 + 1.3, -H / 2 - 0.32, 0]} material={parts.ribbon} visible={false} castShadow>
          <planeGeometry args={[0.26, 1.1]} />
        </mesh>
      </group>
    </group>
  );
}
