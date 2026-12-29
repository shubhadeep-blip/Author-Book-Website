import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, addEffect, useFrame, useThree } from "@react-three/fiber";
import { FEATURED, SET, bookBySlug, type Book, type RoomId } from "../site.config";
import { artOf, loadCover, loadFonts } from "../textures";
import { readingRoom, repeat } from "../matter";
import { S, TOUCH, BOOK_H, BOOK_W, CAM_Z, FOV, VIEW_H, lerp, type PageSide } from "../stageState";
import { DECK, M, PINNED, follow, sectionPx, smoother, tick } from "../motion";
import { makePose, shelfTick, slipcasePose } from "../poses";
import { isHeld } from "../play";
import { opening } from "../opening";
import BookModel from "./Book";

// A rounder penumbra: sixteen samples where three.js takes five, which shows as grain.
const SAMPLES = (from: number, to: number) =>
  `for ( int i = ${from}; i < ${to}; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 16, phi ) * radius, shadowCoord.z ) );`;
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  /shadow = \(\s*texture\( shadowMap[\s\S]*?\) \* 0\.2;/,
  TOUCH
    // most of the picture lies wholly in the light or wholly in the shade: where the outer six agree on that, a phone is spared the rest
    ? `shadow = 0.0;
  ${SAMPLES(10, 16)}
  if ( shadow > 0.001 && shadow < 5.999 ) { ${SAMPLES(0, 10)} shadow /= 16.0; } else shadow /= 6.0;`
    : `shadow = 0.0;
  ${SAMPLES(0, 16)}
  shadow /= 16.0;`
);

// ─── Light ──────────────────────────────────────────────────────────────────
// Together the day lights come to just under full white, so covers keep their own colours.
// `room` is how strongly the windows of the reading room show in film, foil and cloth.
interface Light { amb: number; key: number; fill: number; lamp: number; shade: number; tint: THREE.Color; room: number }
const light = (amb: number, key: number, fill: number, lamp: number, shade: number, tint: string, room = 0.3): Light =>
  ({ amb: amb * 0.58, key, fill, lamp, shade, tint: new THREE.Color(tint), room });
const DAY = light(1.05, 1.95, 0.55, 0, 0.3, "#fffaf2");
const NIGHT = light(0.7, 0.92, 0.46, 1.05, 0.52, "#ffeede", 0.15); // dimmer, but a cover keeps its own colours
// what light there is besides the lamp comes from the sky: plain by day, blue by night
const SKY = new THREE.Color("#dfe4f2"), MOON = new THREE.Color("#8fa8ff");
const FROM = new THREE.Vector3(-15, 11, 34), FROM_SIDE = new THREE.Vector3(-21, 14, 31);
/** Each room on the shelf is lit in its own way. */
const ROOM_LIGHT: Record<RoomId, Light> = {
  "horror": light(0.9, 1.5, 0.3, 0.4, 0.45, "#ffe9da"),
  "thriller": light(0.85, 1.7, 0.6, 0, 0.45, "#d3e6ff"),
  "dark-fantasy": light(0.85, 1.45, 0.75, 0.2, 0.4, "#d6cdff"),
  "romance": light(1.0, 2.0, 0.35, 0, 0.3, "#ffe0cc"),
  "mixed": light(0.98, 1.95, 0.3, 0, 0.32, "#ffe6b4"),
  "essays": DAY,
};

/** Shadows on the wall fade out before they reach the words at its foot: between these two heights, in device px. */
const words = { value: new THREE.Vector2(-2, -1) };
const aboveWords = (m: THREE.WebGLProgramParametersWithUniforms) => {
  m.uniforms.words = words;
  m.fragmentShader = m.fragmentShader
    .replace("uniform float opacity;", "uniform float opacity;\nuniform vec2 words;")
    .replace("( 1.0 - getShadowMask() )", "( 1.0 - getShadowMask() ) * smoothstep( words.x, words.y, gl_FragCoord.y )");
};

/**
 * The part of the scene that is lit for shadows, across, and how many points that takes. All of the shelf in a
 * wide window; on a phone only what its narrow one can show, as finely as before and at a third of the work.
 */
const WIDE = 24, FINE = 2048 / (2 * WIDE);
function reach(aspect: number) {
  const half = (VIEW_H * aspect) / 2;
  const left = TOUCH ? Math.min(WIDE, half * 1.14 + 7.2) : WIDE, right = TOUCH ? Math.min(WIDE, half * 0.95 + 2.4) : WIDE;
  return { left: -left, right, points: Math.round((left + right) * FINE) };
}

function Lights() {
  const key = useRef<THREE.DirectionalLight>(null!);
  const fill = useRef<THREE.DirectionalLight>(null!);
  const amb = useRef<THREE.AmbientLight>(null!);
  const lamp = useRef<THREE.SpotLight>(null!);
  const shade = useRef<THREE.ShadowMaterial>(null!);
  const wall = useRef<THREE.Mesh>(null!);
  const { gl, scene } = useThree();
  const across = useThree((s) => reach(s.size.width / s.size.height).points), { left, right } = reach(useThree((s) => s.size.width / s.size.height));
  useLayoutEffect(() => { // drawn anew at its new size
    const { shadow } = key.current;
    shadow.map?.dispose();
    shadow.map = null;
  }, [across]);
  useEffect(() => {
    const room = readingRoom(gl);
    scene.environment = room;
    scene.environmentIntensity = DAY.room;
    return () => { scene.environment = null; room.dispose(); };
  }, [gl, scene]);
  useFrame(() => {
    const inRoom = S.mode === "detail" || (S.mode === "home" && M.shelf > 0.5);
    const to = S.night ? NIGHT : inRoom ? ROOM_LIGHT[S.room] : DAY;
    const k = S.reduced ? 1 : follow(S.slow ? 0.5 : 3.5, M.dt);
    amb.current.intensity += (to.amb - amb.current.intensity) * k;
    key.current.intensity += (to.key - key.current.intensity) * k;
    fill.current.intensity += (to.fill - fill.current.intensity) * k;
    lamp.current.intensity += (to.lamp - lamp.current.intensity) * k;
    // as the shelf scrolls away its shadows go first, so none is cut off by the page below
    const gone = S.mode === "home" && !TOUCH ? smoother(0.05, 0.6, (M.y - sectionPx() * PINNED) / S.size.h) : 0;
    const soft = S.mode === "home" ? lerp(1, 0.6, M.shelf) : 1; // a whole row casts a good deal of it
    shade.current.opacity += (to.shade * soft * (1 - gone) - shade.current.opacity) * (gone ? 1 : k);
    const { room, shelf } = DECK, under = room.top + room.height;
    if (S.mode === "home" || S.mode === "detail") {
      // on its own page a book that has been turned has its words beside it, and none below
      const from = S.size.h - (S.mode === "home" ? lerp(under, shelf.top + shelf.height - shelf.under, M.shelf) : lerp(under, DECK.rect.top + DECK.rect.height, Math.min(1, M.side)));
      words.value.set(from, from + 70).multiplyScalar(gl.getPixelRatio());
    } else if (S.mode === "cart") words.value.set(S.size.h - under, S.size.h - under + 150).multiplyScalar(gl.getPixelRatio()); // clear of the list
    else words.value.set(-2, -1);
    key.current.color.lerp(to.tint, k);
    fill.current.color.lerp(S.night ? MOON : SKY, k);
    // on the shelf a cover faces the reader squarely: light from further round, so that its blacks stay black
    key.current.position.lerpVectors(FROM, FROM_SIDE, S.mode === "home" ? M.shelf : 0);
    scene.environmentIntensity += (to.room - scene.environmentIntensity) * k;
    // the reading lamp follows the pointer, from high enough not to be mirrored in a cover that faces the reader
    const half = (VIEW_H * S.size.w) / S.size.h / 2;
    const f = S.reduced ? 1 : follow(6, M.dt);
    lamp.current.position.x += (S.pointer.nx * half - lamp.current.position.x) * f;
    lamp.current.position.y += (S.pointer.ny * (VIEW_H / 2) + 13 - lamp.current.position.y) * f;
    lamp.current.target.position.set(lamp.current.position.x * 0.9, lamp.current.position.y - 13, 0);
    lamp.current.target.updateMatrixWorld();
    // the wall that catches the shadows steps back to make room for the shelf
    const z = S.mode === "open" ? -3.6 : -5.4 - 6 * smoother(0.2, 0.6, S.mode === "home" ? M.shelf : 0);
    const at = wall.current.position, u = VIEW_H / S.size.h;
    at.z += (z - at.z) * (S.reduced ? 1 : follow(9, M.dt));
    // on a painting, shadows end at its lower and right-hand edge
    const off = S.mode === "home" ? M.shelf * 40 : 0, far = (CAM_Z - at.z) / CAM_Z;
    const right = Math.min(65, ((DECK.rect.left + DECK.rect.width - S.size.w / 2) * u + off) * far);
    const foot = Math.max(-35, ((S.size.h / 2 - DECK.rect.top - DECK.rect.height) * u - off) * far);
    at.x = (right - 65) / 2;
    at.y = (35 + foot) / 2;
    wall.current.scale.set(65 + right, Math.max(0.01, 35 - foot), 1);
  });
  return (
    <>
      <directionalLight
        ref={key}
        position={FROM}
        intensity={DAY.key}
        castShadow
        shadow-mapSize={[across, 2048]}
        shadow-camera-left={left}
        shadow-camera-right={right}
        shadow-camera-top={17}
        shadow-camera-bottom={-17}
        shadow-camera-near={6}
        shadow-camera-far={80}
        shadow-radius={11}
        shadow-bias={-0.0008}
        shadow-normalBias={0.03}
      />
      <directionalLight ref={fill} position={[14, 20, 16]} intensity={DAY.fill} color={SKY} />
      <ambientLight ref={amb} intensity={DAY.amb} />
      <spotLight ref={lamp} position={[0, 13, 26]} angle={0.42} penumbra={1} decay={0} color="#ffdcb8" intensity={0} />
      <mesh ref={wall} position={[0, 0, -5.4]} receiveShadow>
        <planeGeometry />
        <shadowMaterial ref={shade} opacity={DAY.shade} depthWrite={false} onBeforeCompile={aboveWords} />
      </mesh>
    </>
  );
}

// ─── The slipcase around a complete set, in the cart ────────────────────────
function Slipcase() {
  const g = useRef<THREE.Group>(null!);
  const pose = useRef(makePose());
  const age = useRef(0);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: SET.cloth, roughness: 0.9, bumpMap: repeat("weave", 3, 3), bumpScale: 2.4 }), []);
  const boards = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(() => {
    const inner = slipcasePose(pose.current);
    const p = pose.current;
    p.on &&= SET.slugs.every((s) => S.ready.has(s)); // not before its books
    g.current.visible = p.on;
    if (!p.on) { age.current = 0; return; }
    age.current += M.dt;
    const k = S.reduced ? 1 : smoother(0, 1, (age.current - 0.35) / 0.9);
    g.current.position.copy(p.p);
    // slides on from behind, along its own depth
    g.current.quaternion.copy(p.q);
    g.current.translateZ(-(1 - k) * 16);
    g.current.visible = k > 0.02;
    g.current.scale.setScalar(p.s);
    const h = inner + 0.12, w = BOOK_H + 0.14, d = BOOK_W, t = 0.13;
    const set = (i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
      boards.current[i]?.position.set(x, y, z);
      boards.current[i]?.scale.set(sx, sy, sz);
    };
    set(0, 0, h / 2 + t / 2, -0.1, w + t * 2, t, d);
    set(1, 0, -h / 2 - t / 2, -0.1, w + t * 2, t, d);
    set(2, -w / 2 - t / 2, 0, -0.1, t, h, d);
    set(3, w / 2 + t / 2, 0, -0.1, t, h, d);
    set(4, 0, 0, -d / 2 - 0.1 - t / 2, w + t * 2, h + t * 2, t);
  });
  return (
    <group ref={g} visible={false}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} ref={(m) => { boards.current[i] = m; }} material={mat} castShadow receiveShadow>
          <boxGeometry />
        </mesh>
      ))}
    </group>
  );
}

// ─── Pointing at books (the canvas itself ignores pointer events) ───────────
function Pointing() {
  const { camera, scene } = useThree();
  const frame = useRef(0);
  useEffect(() => {
    const ray = new THREE.Raycaster();
    const at = new THREE.Vector2();
    const cast = (nx: number, ny: number) => {
      ray.setFromCamera(at.set(nx, ny), camera);
      const books = scene.children.filter((o) => o.userData.slug && o.visible);
      return ray.intersectObjects(books, true);
    };
    S.pick = (nx, ny) => {
      const hit = cast(nx, ny)[0];
      if (!hit) return null;
      let o: THREE.Object3D | null = hit.object;
      while (o && !o.userData.slug) o = o.parent;
      if (!o) return null;
      const x = hit.point.x - o.position.x;
      return { slug: o.userData.slug as string, side: x > 0 ? 1 : -1 };
    };
    S.pagePoint = (nx, ny) => {
      const hit = cast(nx, ny)[0];
      const side = hit?.object.userData.page as PageSide | undefined;
      return hit?.uv && side ? { side, x: hit.uv.x, y: 1 - hit.uv.y } : null;
    };
    return () => { S.pick = null; S.pagePoint = null; };
  }, [camera, scene]);
  useFrame(() => {
    if (frame.current++ % 3) return;
    const root = document.documentElement;
    root.toggleAttribute("data-held", isHeld());
    if (isHeld()) return; // it stays in the hand, wherever the cursor goes
    const live = S.pointer.free && M.navK >= 1;
    S.hover = live ? S.pick?.(S.pointer.nx, S.pointer.ny)?.slug ?? null : null;
    const point = !S.hover ? "" : S.mode === "cart" || S.hover === S.front ? "grab" : "book";
    if (root.dataset.point !== point) root.dataset.point = point;
  });
  return null;
}

/** Runs the shared clock before anything on the stage is placed. */
function Clock() {
  const size = useThree((s) => s.size), setDpr = useThree((s) => s.setDpr);
  useEffect(() => {
    S.size.w = size.width;
    S.size.h = size.height;
    was.sum = NaN;
  }, [size]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    S.staged = true;
    const off = addEffect((t) => tick(t));
    return () => { S.staged = false; off(); };
  }, []);
  useFrame(() => shelfTick(), -10);

  // Drawing is the dearest thing on the page, so a frame that would look like the last is not
  // drawn again: a book at rest costs nothing, and neither does one that is out of sight.
  const was = useRef({ sum: NaN, same: 0, late: 0, seen: 0, dpr: 0 }).current;
  useFrame(({ gl, scene, camera }) => {
    if (S.idle) { was.sum = NaN; return; }
    const { width, height } = gl.domElement;
    let sum = width * 3 + height;
    const mix = (v: number) => { sum = sum * 1.000003 + v; };
    for (const o of scene.children) {
      if (!o.visible) { mix(0.37); continue; }
      const { position: p, quaternion: q, scale: s } = o;
      mix(p.x); mix(p.y * 1.3); mix(p.z * 1.7); mix(q.x); mix(q.y * 1.3); mix(q.z * 1.7); mix(q.w * 2.1); mix(s.x); mix(s.y);
      const l = o as THREE.DirectionalLight;
      if (l.isLight) { mix(l.intensity); mix(l.color.r + l.color.g * 1.3 + l.color.b * 1.7); }
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (m) mix(m.opacity);
    }
    mix(scene.environmentIntensity);
    mix(words.value.x + words.value.y * 1.3);
    was.same = Math.abs(sum - was.sum) < 1e-6 ? was.same + 1 : 0;
    was.sum = sum;
    // an open book has pages that move by themselves; and now and then one is drawn for good measure
    if (was.same > 3 && !M.open && S.mode !== "open" && was.same % 120) return;
    gl.render(scene, camera);

    // a machine that cannot keep up is given fewer pixels to fill, not fewer frames
    was.dpr ||= gl.getPixelRatio();
    if (was.same || !S.live || document.hidden || (TOUCH && S.ready.size < S.order.length)) return; // on a phone the frames in which a book arrives are late for another reason
    was.seen++;
    if (M.dt > 0.024) was.late++;
    if (was.seen < (TOUCH ? 40 : 90)) return;
    if (was.late > (TOUCH ? 16 : 40) && was.dpr > 1) setDpr((was.dpr = Math.max(1, was.dpr - 0.35)));
    was.seen = was.late = 0;
  }, 1);
  return null;
}

const frame = () => new Promise((r) => requestAnimationFrame(r));

/**
 * Brings the books in one after another, the one in front first. Each is fetched, drawn and moved to
 * the graphics card before it appears; after the first that is done a little in every frame, and
 * between the visitor's own moves. So the first book is there at once, and the page never stutters
 * for the rest.
 */
function Books({ onReady }: { onReady: () => void }) {
  const [here, setHere] = useState<Book[]>([]);
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let gone = false;
    void (async () => {
      const first = S.front ?? S.slug;
      const todo = new Set([first, ...(S.mode === "cart" ? S.cart : []), ...FEATURED, ...S.order]);
      // wherever the visitor has got to: the book in front and, on the shelf, those around it
      const far = (slug: string) => Math.abs(S.order.indexOf(slug) - S.order.indexOf(S.selected ?? first));
      const next = () => (M.shelf > 0 ? [...todo].sort((a, b) => far(a) - far(b))[0] : S.front && todo.has(S.front) ? S.front : [...todo][0]);
      const covers = new Map<string, Promise<unknown>>();
      const cover = (slug: string) => {
        if (!covers.has(slug)) covers.set(slug, loadCover(bookBySlug(slug)));
        return covers.get(slug);
      };
      await Promise.all([loadFonts(), cover(first)]);
      todo.forEach(cover);
      while (todo.size && !gone) {
        const slug = next(), b = bookBySlug(slug);
        todo.delete(slug);
        await cover(slug);
        for (const wait = performance.now(); S.live && M.speed && performance.now() - wait < 500;) await frame(); // till the page is at rest, though never for long
        let began = performance.now();
        for (const draw of artOf(b)) {
          if (S.live && performance.now() - began > 8) { await frame(); began = performance.now(); }
          if (gone) return;
          gl.initTexture(draw());
        }
        setHere((had) => [...had, b]);
        await frame(); // it is on the stage now, not yet to be seen
        if (gone) return;
        await gl.compileAsync(scene, camera);
        S.ready.add(slug);
        if (S.live) continue;
        if (opening.on) { // the opening covers the page still: the books of all four posters are got ready behind it, as fast as may be
          opening.book();
          if (FEATURED.every((s) => S.ready.has(s))) await opening.gone; // the rest when it is out of the way
          continue;
        }
        S.live = true;
        onReady();
      }
    })();
    void opening.left.then(() => { if (!gone && !S.live && S.ready.size) { S.live = true; onReady(); } });
    return () => { gone = true; };
  }, [gl, scene, camera, onReady]);
  return here.map((b) => <BookModel key={b.slug} book={b} />);
}

/** A phone may take the graphics card away from a page left in the background, and give it back. If it does not, the flat covers stand in. */
function Loss({ onBack, onFail }: { onBack: () => void; onFail: () => void }) {
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    let t = 0;
    const lost = () => { t = window.setTimeout(onFail, 4000); };
    const back = () => { clearTimeout(t); onBack(); };
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", back);
    return () => {
      clearTimeout(t);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", back);
    };
  }, [canvas, onBack, onFail]);
  return null;
}

/** On a phone the picture scrolls away with the page. It stays the same picture: only another size makes a new one of it. */
function keepPicture(gl: THREE.WebGLRenderer) {
  const set = gl.setSize.bind(gl);
  let had = "";
  gl.setSize = (w, h, style) => {
    const now = [w, h, gl.getPixelRatio()].join();
    if (now !== had) { had = now; set(w, h, style); }
  };
}
/** A small phone starts with fewer points to an inch than the sharpest it can show; the eye hardly tells, the graphics card does. */
const SHARP = TOUCH && ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4 ? 1.6 : 2;

export default function Stage({ onReady, onFail }: { onReady: () => void; onFail: () => void }) {
  const [card, setCard] = useState(0); // counts up when the graphics card is given back
  const back = useCallback(() => setCard((n) => n + 1), []);
  return (
    <Canvas
      shadows="percentage"
      flat
      dpr={[1, SHARP]}
      resize={TOUCH ? { scroll: false } : undefined}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: FOV, position: [0, 0, CAM_Z], near: 10, far: 120 }}
      style={{ pointerEvents: "none" }}
      onCreated={({ gl, size }) => {
        if (TOUCH) keepPicture(gl);
        S.size.w = size.width;
        S.size.h = size.height;
      }}
    >
      <Clock key={`clock ${card}`} />
      <Lights key={`lights ${card}`} />
      <Books onReady={onReady} />
      <Loss onBack={back} onFail={onFail} />
      <Slipcase />
      <Pointing />
    </Canvas>
  );
}
