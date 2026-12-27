import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, addEffect, useFrame, useThree } from "@react-three/fiber";
import { BOOKS, SET, type RoomId } from "../site.config";
import { bookTextures } from "../textures";
import { readingRoom, repeat } from "../matter";
import { S, BOOK_H, BOOK_W, CAM_Z, FOV, VIEW_H, lerp, type PageSide } from "../stageState";
import { DECK, M, PINNED, follow, sectionPx, smoother, tick } from "../motion";
import { makePose, shelfTick, slipcasePose } from "../poses";
import { isHeld } from "../play";
import BookModel from "./Book";

// A rounder penumbra: sixteen samples where three.js takes five, which shows as grain.
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  /shadow = \(\s*texture\( shadowMap[\s\S]*?\) \* 0\.2;/,
  `shadow = 0.0;
  for ( int i = 0; i < 16; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 16, phi ) * radius, shadowCoord.z ) );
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

function Lights() {
  const key = useRef<THREE.DirectionalLight>(null!);
  const fill = useRef<THREE.DirectionalLight>(null!);
  const amb = useRef<THREE.AmbientLight>(null!);
  const lamp = useRef<THREE.SpotLight>(null!);
  const shade = useRef<THREE.ShadowMaterial>(null!);
  const wall = useRef<THREE.Mesh>(null!);
  const { gl, scene } = useThree();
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
    const gone = S.mode === "home" ? smoother(0.05, 0.6, (M.y - sectionPx() * PINNED) / S.size.h) : 0;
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
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-24}
        shadow-camera-right={24}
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
    p.on &&= S.live; // not before its books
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
  }, [size]);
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
    if (was.same || document.hidden) return;
    was.seen++;
    if (M.dt > 0.024) was.late++;
    if (was.seen < 90) return;
    if (was.late > 40 && was.dpr > 1) setDpr((was.dpr = Math.max(1, was.dpr - 0.35)));
    was.seen = was.late = 0;
  }, 1);
  return null;
}

/** Moves all artwork to the graphics card before anything is shown, a few pieces a frame. */
function Warm({ onReady }: { onReady: () => void }) {
  const todo = useMemo(() => BOOKS.flatMap(bookTextures), []);
  useFrame(({ gl, scene, camera }) => {
    if (S.live) return;
    const next = todo.splice(0, 4);
    next.forEach((t) => gl.initTexture(t));
    if (next.length) return;
    gl.compile(scene, camera);
    S.live = true;
    onReady();
  });
  return null;
}

export default function Stage({ onReady }: { onReady: () => void }) {
  return (
    <Canvas
      shadows="percentage"
      flat
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: FOV, position: [0, 0, CAM_Z], near: 10, far: 120 }}
      style={{ pointerEvents: "none" }}
      onCreated={({ size }) => {
        S.size.w = size.width;
        S.size.h = size.height;
      }}
    >
      <Clock />
      <Warm onReady={onReady} />
      <Lights />
      {BOOKS.map((b) => <BookModel key={b.slug} book={b} />)}
      <Slipcase />
      <Pointing />
    </Canvas>
  );
}
