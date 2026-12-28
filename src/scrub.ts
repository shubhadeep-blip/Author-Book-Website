// ─── What is moved by scrolling ─────────────────────────────────────────────
// Every scene is moved by `tick()`, in the same frame and from the same scroll position as the
// page and the books. Where things stand is measured only when the page changes size, so a
// frame of scrolling never asks the browser to lay anything out.

import { TOUCH, winPx } from "./stageState";

/** Where a scene begins and ends: "edge of it, edge of the window", each start, center, end or a share. */
export type Offset = [string, string];
const share = (s: string) => (s === "start" ? 0 : s === "center" ? 0.5 : s === "end" ? 1 : Number(s));
const pair = (s: string) => s.split(" ").map(share) as [number, number];

export interface Scrub { p: number; stop: () => void }
interface Item { el: HTMLElement; ends: [number, number][]; run: (p: number) => void; from: number; to: number; p: number }
const items = new Set<Item>();

export interface Ground { el: HTMLElement; top: number; bottom: number }
let grounds: Ground[] = [];
let stale = true, high = 1;
/** Measure again before the next frame. */
export const measureAgain = () => { stale = true; };
const sizes = new ResizeObserver(measureAgain);
sizes.observe(document.documentElement);
sizes.observe(document.body);
window.addEventListener("resize", measureAgain);

const windowPx = () => (TOUCH ? winPx() : document.documentElement.clientHeight);
function place(it: Item) {
  const r = it.el.getBoundingClientRect(), top = r.top + window.scrollY;
  [it.from, it.to] = it.ends.map(([at, on]) => top + at * r.height - on * high);
}
const progress = (it: Item, y: number) => {
  const p = (y - it.from) / (it.to - it.from || 1);
  return p < 0 ? 0 : p > 1 ? 1 : p;
};
function measure() {
  stale = false;
  high = windowPx();
  items.forEach(place);
  grounds = [...document.querySelectorAll<HTMLElement>("[data-ground]")].map((el) => {
    const r = el.getBoundingClientRect();
    return { el, top: r.top + window.scrollY, bottom: r.bottom + window.scrollY };
  });
}

/** Hands `run` how far `el` has been scrolled, 0 to 1, whenever that changes. */
export function scrub(el: HTMLElement, offset: Offset, run: (p: number) => void): Scrub {
  const it: Item = { el, ends: offset.map(pair), run, from: 0, to: 1, p: 0 };
  high = windowPx();
  place(it);
  it.p = progress(it, window.scrollY);
  items.add(it);
  sizes.observe(el);
  stale = true;
  return { get p() { return it.p; }, stop: () => { items.delete(it); sizes.unobserve(el); } };
}

/** Once a frame, after the page has moved. */
export function scrubAll(y: number) {
  if (stale) measure();
  for (const it of items) {
    const p = progress(it, y);
    if (p === it.p) continue;
    it.p = p;
    it.run(p);
  }
}
/** The parts of the page that lend it their ink, and where they are. */
export const groundsNow = () => grounds;
