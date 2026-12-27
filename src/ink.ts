// ─── Ink ────────────────────────────────────────────────────────────────────
// Every book, room and section is printed in one ink: a ground, the text on it and the
// colour of its big lettering. By night the same poster is seen with the lights down.
import type { CSSProperties } from "react";

/** `night`: its own colours with the lights down, where turning them down is not enough. */
export interface Ink { bg: string; ink: string; pop: string; night?: Omit<Ink, "night"> }

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => {
  const x = rgb(a), y = rgb(b);
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join("")}`;
};
/** Dark words on a light ground. */
export const isPale = (p: Ink) => {
  const [r, g, b] = rgb(p.bg);
  return r * 0.3 + g * 0.59 + b * 0.11 > 150;
};
const DARK = "#04060c";

/** The colours as they are by day, or with the lights down. A pale poster turns inside out. */
export function lit(p: Ink, night: boolean): Ink {
  if (!night) return { bg: p.bg, ink: p.ink, pop: p.pop };
  if (p.night) return p.night;
  return isPale(p) ? { bg: mix(p.pop, DARK, 0.76), ink: mix(p.bg, "#ffffff", 0.6), pop: p.bg } : { bg: mix(p.bg, DARK, 0.6), ink: p.ink, pop: p.pop };
}
/** For the style of anything that wears its own ink. */
export const wear = (p: Ink) => ({ "--bg": p.bg, "--ink": p.ink, "--accent": p.pop }) as CSSProperties;

/** Below the shelf. */
export const SECTIONS = {
  start: { bg: "#DDE5E2", ink: "#10241F", pop: "#2C6A5B" }, // morning mist over water
  tonight: { bg: "#10173F", ink: "#F3EBDA", pop: "#F5C878" }, // ten o'clock, always night
  signed: { bg: "#7A0D20", ink: "#FFF1EA", pop: "#FFFFFF" }, // alta, the red dye
  set: { bg: "#E9B44E", ink: "#241300", pop: "#6A1019" }, // marigold: the three dark covers stand out on it
  about: { bg: "#E4E6E1", ink: "#191D1B", pop: "#3A4B45" }, // newsprint
  desk: { bg: "#AC3614", ink: "#FFF0DC", pop: "#FFF0DC", night: { bg: "#0B0D18", ink: "#FFF0DC", pop: "#FFF0DC" } }, // a painted wall; by night a dark room, and only the lamp shows what colour the wall is
  end: { bg: "#EAE3D5", ink: "#241C14", pop: "#54341B" }, // paper by a lamp
  footer: { bg: "#16211D", ink: "#ECEFE8", pop: "#ECEFE8" },
} satisfies Record<string, Ink>;
