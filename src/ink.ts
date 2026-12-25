// ─── Ink ────────────────────────────────────────────────────────────────────
// Every book, room and section is printed in one ink: a ground, the text on it and the
// colour of its big lettering. By night the same poster is seen with the lights down.
import type { CSSProperties } from "react";

export interface Ink { bg: string; ink: string; pop: string }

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
  return isPale(p) ? { bg: mix(p.pop, DARK, 0.76), ink: p.bg, pop: p.bg } : { bg: mix(p.bg, DARK, 0.6), ink: p.ink, pop: p.pop };
}
/** For the style of anything that wears its own ink. */
export const wear = (p: Ink) => ({ "--bg": p.bg, "--ink": p.ink, "--accent": p.pop }) as CSSProperties;

/** Below the shelf. */
export const SECTIONS = {
  tonight: { bg: "#141C54", ink: "#F6EBD2", pop: "#FFB52E" }, // ten o'clock, always night
  signed: { bg: "#A80D27", ink: "#FFF4EC", pop: "#FFFFFF" }, // alta, the red dye
  about: { bg: "#F7BC12", ink: "#1D1503", pop: "#1D1503" }, // a Kolkata taxi
  footer: { bg: "#1D1503", ink: "#FFE7A8", pop: "#F7BC12" },
} satisfies Record<string, Ink>;
