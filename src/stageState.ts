// Mutable, frame-rate state shared between the DOM app and the 3D stage.
// React state stays in App; this object is read inside the frame loop.

import type { RoomId } from "./site.config";

/** "page": plain reading, with no books on the stage. */
export type Mode = "home" | "detail" | "open" | "cart" | "page";
export type BookView = "front" | "spine" | "back";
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
  ink: string; // of the section the header lies on; empty above them
  covered: boolean; // page content scrolls underneath the header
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
  view: "front" as BookView, // which side the detail view shows
  page: 1, // folio of the open book
  flatShelf: false, // index table instead of the shelf
  reduced: false,

  live: false, // artwork is on the graphics card; books may appear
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
};

export const BOOK_H = 11.3;
export const BOOK_W = 7.6;

export const FOV = 18;
export const CAM_Z = 54;
/** World units covered by the stage's height at z = 0. */
export const VIEW_H = 2 * CAM_Z * Math.tan((FOV / 2) * (Math.PI / 180));

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Phones read one page at a time. */
export const isNarrow = () => window.innerWidth < 768;
/** Below this width the picture sits above the text instead of beside it. */
export const isStacked = () => window.innerWidth < 1024;
