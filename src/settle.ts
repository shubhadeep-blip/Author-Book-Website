// ─── Coming to rest ─────────────────────────────────────────────────────────
// Let go of between two posters, or two rooms, the page carries on to the one it was heading for:
// no pause, no jolt, and never back against the hand. So it does not come to a stop on two halves.
import type Lenis from "lenis";
import { LAST, M, heroRestY, shelfRestY, smoother, travel } from "./motion";
import { S, clamp01 } from "./stageState";

const QUIET = 160; // ms without a turn of the wheel: the hand has gone
const SPENT = 180; // ms without the page moving: a swipe has run out

/** Places to stop, and how much of the next one shows, `r` of the way from stop `i` to it. */
interface Row { stops: number[]; shown: (i: number, r: number) => number }

/** The posters and the shelf; then every scene that says in `data-stops` how many it has. */
function rows(): Row[] {
  const all: Row[] = [{ stops: [...Array.from({ length: LAST + 1 }, (_, i) => heroRestY(i)), shelfRestY()], shown: (i, r) => (i < LAST ? travel(r) : r) }];
  document.querySelectorAll<HTMLElement>("[data-stops]").forEach((el) => {
    const last = Number(el.dataset.stops) - 1, top = el.getBoundingClientRect().top + window.scrollY, run = el.offsetHeight - window.innerHeight;
    if (run > 0) all.push({ stops: Array.from({ length: last + 1 }, (_, i) => Math.ceil(top + (run * i) / last)), shown: (_, r) => turned(r) });
  });
  return all;
}
/** A scene with stops holds still around each of them and moves on in between: `r` of the way there → how far it has come. */
export const turned = (r: number) => smoother(0.16, 0.84, r);
/** Leaves at the speed it already has, `m`, and arrives at none. */
const carry = (m: number) => (t: number) => t * (1 - t) ** 2 * m + t * t * (3 - 2 * t);

/** Watches the wheel, the keys and the finger on the home page. Returns how to stop. */
export function comeToRest(glide: Lenis) {
  let timer = 0, way = 0, finger = false, swiped = false;
  const finish = () => {
    if (S.mode !== "home" || finger || !way) return;
    const from = window.scrollY, heading = swiped ? from : glide.targetScroll;
    const row = rows().find(({ stops }) => heading > stops[0] && heading < stops[stops.length - 1]);
    if (!row) return; // elsewhere the page is free
    const { stops } = row, i = stops.findIndex((_, k) => stops[k + 1] > heading);
    const shown = row.shown(i, clamp01((heading - stops[i]) / (stops[i + 1] - stops[i])));
    if (shown < 0.03 || shown > 0.985) return; // as good as at rest
    const to = stops[way > 0 ? i + 1 : i], far = to - from;
    if (Math.abs(far) < 2) return;
    const speed = swiped ? 0 : Math.max(0, (glide.velocity / M.dt) * Math.sign(far)); // px in a second, towards it
    // the curve can leave at up to three times its own average: faster than that, and it is given less time
    const time = Math.min(1.7, 0.7 + (0.55 * Math.abs(far)) / window.innerHeight, speed ? Math.max(0.3, (3 * Math.abs(far)) / speed) : Infinity);
    glide.scrollTo(to, { duration: time, easing: carry(Math.min(3, (speed * time) / Math.abs(far))) });
  };
  const wait = (ms: number) => { clearTimeout(timer); timer = window.setTimeout(finish, ms); };
  const off = glide.on("virtual-scroll", ({ deltaX, deltaY, event }) => {
    if (event.type.startsWith("touch")) {
      finger = event.type !== "touchend";
      swiped = true;
      if (Math.abs(deltaY) > Math.abs(deltaX)) way = Math.sign(deltaY);
      if (event.type === "touchstart") way = 0;
      if (finger) clearTimeout(timer); else wait(SPENT);
      return;
    }
    if (event.defaultPrevented || event.ctrlKey || !deltaY || Math.abs(deltaX) > Math.abs(deltaY)) return;
    way = Math.sign(deltaY);
    swiped = false;
    wait(QUIET);
  });
  const moved = () => { if (swiped && !finger && glide.isScrolling !== "smooth") wait(SPENT); };
  window.addEventListener("scroll", moved, { passive: true });
  return () => {
    clearTimeout(timer);
    off();
    window.removeEventListener("scroll", moved);
  };
}
