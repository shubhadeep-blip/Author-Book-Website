// ─── Playing with the books ─────────────────────────────────────────────────
// Books lean a little towards the cursor. Drag one and it turns in the hand;
// let go and it keeps its spin for a moment, then settles where it belongs.
// Everything here is laid over the pose a book already has, so it can never
// fight with scrolling.
import * as THREE from "three";
import { S, clamp01 } from "./stageState";
import { DECK, damp, follow, type Damped } from "./motion";

const LEAN = { yaw: 0.24, pitch: 0.15 }; // the most a book leans towards the cursor
const PER_PX = 0.0078; // radians for each pixel dragged: 400px is half a turn
const MAX_SPIN = 13;
const MAX_PITCH = 0.85;
const TURN = Math.PI * 2;

/** The stack in the cart is picked up as one. */
export const STACK = "stack";

const lean = { yaw: { v: 0, vel: 0 } as Damped, pitch: { v: 0, vel: 0 } as Damped };
const lift: Damped = { v: 0, vel: 0 };
const spin = {
  what: null as string | null, // the book in the hand, or still settling
  held: false,
  yaw: 0, pitch: 0,
  vy: 0, vp: 0, // radians a second
  to: 0, // whole turns it will come to rest at
  moved: 0,
};
/** How far the row on the shelf has been pulled along, in world units. */
export const row: Damped & { to: number; held: boolean } = { v: 0, vel: 0, to: 0, held: false };

export const isHeld = () => spin.held || row.held;

export function pickUp(what: string) {
  if (spin.what !== what) { spin.yaw = spin.pitch = 0; }
  spin.what = what;
  spin.held = true;
  spin.vy = spin.vp = 0;
  spin.moved = performance.now();
}

export function dragBy(dx: number, dy: number) {
  if (!spin.held) return;
  const now = performance.now(), dt = Math.max(0.004, (now - spin.moved) / 1000);
  spin.moved = now;
  const y = dx * PER_PX, p = dy * PER_PX * 0.8;
  spin.yaw += y;
  spin.pitch += p * (1 - clamp01(Math.abs(spin.pitch) / MAX_PITCH) * (Math.sign(p) === Math.sign(spin.pitch) ? 1 : 0));
  spin.vy += (y / dt - spin.vy) * 0.45;
  spin.vp += (p / dt - spin.vp) * 0.45;
}

export function letGo() {
  row.held = false;
  row.to = 0;
  if (!spin.held) return;
  spin.held = false;
  if (performance.now() - spin.moved > 90) spin.vy = spin.vp = 0; // held still before letting go
  spin.vy = Math.max(-MAX_SPIN, Math.min(MAX_SPIN, spin.vy));
  spin.vp = Math.max(-4, Math.min(4, spin.vp));
  // a good flick carries it once round; otherwise it swings back
  spin.to = Math.round((spin.yaw + spin.vy * 0.3) / TURN) * TURN;
}

/** Advance by one frame, before any book is placed. */
export function playTick(dt: number) {
  const free = S.pointer.on && !S.reduced && !S.hl && !spin.held;
  const { left, width, top, height } = DECK.rect;
  const cx = S.mode === "home" ? S.size.w / 2 : left + width / 2;
  const nx = Math.max(-1, Math.min(1, (S.pointer.x - cx) / (S.size.w * 0.45)));
  const ny = Math.max(-1, Math.min(1, (S.pointer.y - top - height / 2) / (S.size.h * 0.5)));
  damp(lean.yaw, free ? nx * LEAN.yaw : 0, 0.3, dt);
  damp(lean.pitch, free ? ny * LEAN.pitch : 0, 0.3, dt);
  damp(lift, spin.held ? 1 : S.hover && S.hover === S.front ? 0.4 : 0, 0.18, dt);
  damp(row, row.to, row.held ? 0.07 : 0.24, dt);

  if (!spin.what || spin.held) return;
  if (S.reduced) { spin.yaw = spin.pitch = spin.vy = spin.vp = 0; spin.what = null; return; }
  for (let i = 0; i < 4; i++) {
    const h = dt / 4;
    spin.vy += (-15 * (spin.yaw - spin.to) - 5 * spin.vy) * h;
    spin.vp += (-26 * spin.pitch - 7 * spin.vp) * h;
    spin.yaw += spin.vy * h;
    spin.pitch += spin.vp * h;
  }
  if (Math.abs(spin.yaw - spin.to) + Math.abs(spin.pitch) < 0.002 && Math.abs(spin.vy) + Math.abs(spin.vp) < 0.02) {
    spin.yaw = spin.pitch = spin.vy = spin.vp = spin.to = 0;
    spin.what = null;
  }
}

const _x = new THREE.Vector3(1, 0, 0), _y = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Quaternion();
/** The turn to lay over a book's own pose. `weight` is how much it minds the cursor, 0 to 1. */
export function playTurn(what: string, weight: number, out: THREE.Quaternion): THREE.Quaternion {
  const mine = spin.what === what;
  const yaw = lean.yaw.v * weight + (mine ? spin.yaw : 0), pitch = lean.pitch.v * weight + (mine ? spin.pitch : 0);
  return out.setFromAxisAngle(_x, pitch).multiply(_a.setFromAxisAngle(_y, yaw));
}
/** 0..1: how far this book has been picked up off the page. */
export const lifted = (what: string) => (spin.what === what || (S.front === what && S.hover === what) ? lift.v : 0);

/** Eases a weight towards its goal, so books never jump into or out of play. */
export const ease = (v: number, to: number, dt: number) => (S.reduced ? to : v + (to - v) * follow(7, dt));
