// Mutable, frame-rate state shared between the DOM app and the 3D stage.
// React state stays in App; this object is read inside the frame loop.

import type { RoomId } from "./site.config";

/** "page": plain reading, with no books on the stage. */
export type Mode = "home" | "detail" | "open" | "cart" | "page";
export type PageSide = "l" | "r";

export interface Stroke {
  color: string;
  side: PageSide;
  spread: number;
  points: { x: number; y: number }[]; // 0..1 across and down the page
}

/** What the scroll position on the home page currently shows. */
export interface HomeView {
  zone: "hero" | "shelf" | "below";
  hero: number; // index into FEATURED
  released: boolean; // the pinned stage has started to scroll away
  ground: string; // whose ink the page wears below the shelf ("tonight", "room:horror", "book:arin"); empty above
}

/** What the scroll position on a book's own page currently shows. */
export interface BookPageView {
  side: number; // 0 its front, 1 its back, 2 its spine
  released: boolean; // the poster has started to scroll away
  gone: boolean; // and is out of the way
}

export const S = {
  mode: "home" as Mode,
  night: false,
  slow: false, // the light is going down at ten: eight seconds instead of one
  room: "romance" as RoomId, // whose light falls on the shelf
  nav: 0, // bumped on every change of mode; starts a shared transition
  slug: "kuashar-phool", // book on the detail / open view
  selected: "bhasanbari", // book facing out on the shelf
  order: [] as string[], // shelf order
  groups: [] as string[], // the group each book in `order` stands in; a gap parts two groups
  arranged: 0, // bumped when the shelf is re-arranged
  turning: false, // on its own page the book stays put and turns as the page is scrolled
  page: 1, // folio of the open book
  flatShelf: false, // index table instead of the shelf
  reduced: false,

  live: false, // the first book is ready, or its flat cover: the page can begin
  ready: new Set<string>(), // books whose artwork is on the graphics card: each may appear once it is
  idle: false, // nothing of the posters or the books is in sight: neither is drawn
  staged: false, // the 3D stage is up and runs the clock
  size: { w: 1, h: 1 }, // stage canvas, css px
  // nx/ny -1..1, y up; `on`: a mouse is over the page; `free`: and not over a control
  pointer: { nx: 0, ny: 0, x: 0, y: 0, free: false, on: false },
  hover: null as string | null,
  front: null as string | null, // the book in front, which can be picked up and turned

  hl: null as null | "pink" | "yellow",
  strokes: [] as Stroke[], // for the open book
  drawing: null as Stroke | null,
  strokesTick: 0, // bumped whenever strokes or drawing change
  inscription: "", // dedication being typed for S.slug: name and message, one to a line
  cart: [] as string[], // unique slugs, bottom of the stack first
  slipcase: false,
  bookmark: {} as Record<string, number>, // slug -> folio

  // filled in by the stage
  pick: null as null | ((nx: number, ny: number) => { slug: string; side: -1 | 0 | 1 } | null),
  pagePoint: null as null | ((nx: number, ny: number) => { side: PageSide; x: number; y: number } | null),

  onHome: (_v: HomeView) => {},
  onBookPage: (_v: BookPageView) => {},
  glide: null as null | ((now: number) => void), // moves the page itself, eased, one step a frame
};

export const BOOK_H = 11.3;
export const BOOK_W = 7.6;

export const FOV = 18;
export const CAM_Z = 54;
/** World units covered by the stage's height at z = 0. */
export const VIEW_H = 2 * CAM_Z * Math.tan((FOV / 2) * (Math.PI / 180));

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/**
 * A phone or a tablet. There the browser moves the page itself, under the finger and a little ahead of
 * any script: what is to go with the page has to lie on it, and must not be carried after it.
 */
export const TOUCH = window.matchMedia("(pointer: coarse)").matches; // not asked for `hover: none` too: some phones say that they can hover
document.documentElement.toggleAttribute("data-touch", TOUCH);
/**
 * And there the browser also turns the posters and stops at the shelf: the places to stop are in the page (`.stop`),
 * and no swipe passes more than one. Only a browser too old for that leaves it to `turner.ts`, as a computer does.
 */
export const NATIVE = TOUCH && CSS.supports("scroll-snap-stop", "always");
document.documentElement.toggleAttribute("data-native", NATIVE);
/** Safari's engine: every browser on an iPhone or an iPad. */
export const APPLE = /Apple/.test(navigator.vendor);
let win = 0, ruler: HTMLElement | null = null;
window.addEventListener("resize", () => { win = 0; });
/**
 * How high the window is. On a phone, how high it gets: its address bar goes away as the page is read
 * and comes back, and nothing measured by this jumps when it does. `--win` in the stylesheet.
 */
export function winPx() {
  if (!TOUCH) return window.innerHeight;
  if (!win) {
    if (!ruler) {
      ruler = document.createElement("i");
      ruler.style.cssText = "position:fixed;top:0;left:0;height:100lvh;visibility:hidden;pointer-events:none";
      document.body.append(ruler);
    }
    win = ruler.offsetHeight || window.innerHeight;
  }
  return win;
}
/** A window too low for words under a book, as a phone held sideways: they stand to either side of it. As in the stylesheet. */
export const LOW = "(max-height: 500px) and (min-width: 560px)";
export const isLow = () => window.innerHeight <= 500 && window.innerWidth >= 560;
/** Phones read one page at a time. */
export const isNarrow = () => window.innerWidth < 768;
/** Whether a book is read a page at a time: its two pages side by side would be too small. */
export const onePage = () => isNarrow() || isLow();
/** How high the header is, as the stylesheet has it. */
export const headPx = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--head"));
