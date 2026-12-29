// ─── One scroll, one book ───────────────────────────────────────────────────
// The opening is four posters and then the shelf. There one scroll, however hard, moves the page
// to the next of them and no further, and it always comes to rest on a whole one. From the shelf
// down the page is free, and Lenis eases it, but for his years: there one scroll is one year.
//
// A hand on a wheel or a trackpad sends dozens of events, and a trackpad goes on sending them for
// a second after it has let go. `Stroke` tells where one scroll ends and the next begins.
//
// On a phone or a tablet none of this moves the page: the browser does, from stop to stop (`NATIVE`),
// so it keeps up with the finger however busy the page is. Here the stops are only put in force and
// out: they must not catch the page while a link carries it past them, nor while it is being read.
import type Lenis from "lenis";
import { STEPS } from "./scrub";
import { LAST, panelAt, panelY, shelfRestY, heroRestY, step } from "./motion";
import { APPLE, NATIVE, S, clamp01, winPx } from "./stageState";

/** The shelf comes after the last poster. */
const SHELF = LAST + 1;
const stopY = (i: number) => (i > LAST ? shelfRestY() : heroRestY(i));

/** His years, further down: where the first and the last of them stand, and how far they are apart. None where they are laid out open. */
const years = () => { const s = STEPS.scene; return s && s.to > s.from + 1 ? { top: s.from, end: s.to, each: (s.to - s.from) / STEPS.count } : null; };

const TURN = 1; // seconds from one poster to the next
const GATHER = 1.5; // and from the last one to the shelf, where all the books come together
const YEAR = 0.8; // from one year to the next
const LET_GO = 150; // ms without an event: the hand has let go, and what comes next is another scroll
const LANDED = 0.72; // of the time a turn takes: the book is all but there, and another scroll may send it on

export class Stroke {
  /** How strong it is now, eased; the most it has been; and the least since then. */
  private size = 0; private peak = 0; private low = 0;
  private way = 0; private at = -1e9; private since = 0; private was = 0;
  /** Takes the next event, `d` px at `at` ms. True when it is the first of a new scroll. */
  next(d: number, at: number) {
    const way = Math.sign(d), now = Math.abs(d), gap = at - this.at;
    // with less motion nothing is under way that would hide a late event: one that comes after a hiccup and is weaker than the last still belongs to it
    const quiet = gap > LET_GO && !(S.reduced && gap < 600 && way === this.way && now < this.was);
    this.at = at;
    this.was = now;
    if (!quiet && way === this.way) {
      this.size += (now - this.size) * 0.4;
      if (this.size >= this.peak) this.peak = this.low = this.size;
      else this.low = Math.min(this.low, this.size);
      // what a hand leaves behind only dies away: if it grows again, there is a hand on it again
      if (at - this.since < 300 || this.size < this.low * 1.8 + 6) return false;
    }
    this.way = way;
    this.since = at;
    this.size = this.peak = this.low = now;
    return true;
  }
}

/** Quick to answer, slow to come to rest. */
const settle = (t: number) => { const u = 1 - (1 - t) ** 1.45; return u * u * (3 - 2 * u); };
/** The same from a finger that lets go at a speed of its own, `m`. */
const carry = (m: number) => (t: number) => t * (1 - t) ** 2 * m + t * t * (3 - 2 * t);

export interface Turner {
  /** Once a frame, before anything reads where the page is. */
  frame: (now: number) => void;
  /** Goes to `y` if that is a poster or the shelf and the page is among them. */
  reach: (y: number) => boolean;
  /** Another part of the site moves the page now. */
  halt: () => void;
  stop: () => void;
}

export function onePerScroll(glide: Lenis | null): Turner {
  // everything here is counted in panels, as `M.pos` is: 0 the first poster, `SHELF` the shelf
  let run: { from: number; to: number; k: number; time: number; ease: (t: number) => number } | null = null;
  let last = 0, lately = 0; // when the last frame was, and how long it took
  const here = () => panelAt(window.scrollY);
  const write = (y: number) => window.scrollTo({ top: y, behavior: "instant" });
  const root = document.documentElement;
  let stops = false;
  const snap = (on: boolean) => { if (on !== stops) root.toggleAttribute("data-stops", (stops = on)); };
  const go = (to: number, speed = 0) => {
    const from = here(), far = Math.abs(to - from);
    snap(false);
    glide?.reset(); // or it would carry on to where it was going
    run = null;
    if (S.reduced || far < 0.0005) { write(stopY(to)); return; }
    const time = (Math.max(from, to) > LAST + 0.001 ? GATHER : TURN) * (far < 1 ? Math.max(0.5, far) : 1 + 0.3 * (far - 1));
    const m = Math.min(3, (speed * Math.sign(to - from) * time) / far);
    run = { from, to, k: 0, time, ease: m > 0.3 ? carry(m) : settle };
  };
  const busy = () => !!run && run.k < LANDED;
  /** The next one that way, from wherever the page is. */
  const turn = (way: number) => {
    const p = run ? run.to : here(), to = way > 0 ? Math.floor(p + 0.02) + 1 : Math.ceil(p - 0.02) - 1;
    // sent on before it has quite stopped, it keeps the speed it has
    const speed = run ? ((run.ease(Math.min(1, run.k + 0.01)) - run.ease(run.k)) / 0.01) * ((run.to - run.from) / run.time) : 0;
    go(Math.min(SHELF, Math.max(0, to)), speed);
  };

  const taken = (e: Event) => S.mode !== "home" || document.body.hasAttribute("data-scroll-locked") || !!(e.target as Element).closest?.('dialog, [role="dialog"], [role="listbox"], [data-lenis-prevent]');
  /** The shelf as a list scrolls by itself first. */
  const inList = (e: Event, way: number) => {
    const el = (e.target as Element).closest?.(".shelf-list");
    return !!el && (way < 0 ? el.scrollTop > 0 : el.scrollTop < el.scrollHeight - el.clientHeight - 1);
  };

  // ── wheel and trackpad ──
  const stroke = new Stroke();
  let spent = false, sum = 0; // whether this scroll has had its book; what it has come to until then
  /** A scroll of `by` px below the shelf, with the page on its way to `at`: into his years it goes no further than the first of
      them, or from below the last; among them it is one year; out of them it is free. True where it has been dealt with here. */
  const yearly = (e: Event, by: number, at: number) => {
    const s = years();
    if (!s || !glide) return false;
    const { top, end, each } = s, way = Math.sign(by);
    if (way > 0 ? at > top - 1 && at < end - 1 : at < end + 1 && at > top + 1) {
      e.preventDefault();
      if (!spent && Math.abs(window.scrollY - at) > each * (1 - LANDED)) spent = true; // the last one is still on its way
      sum += by;
      if (spent || Math.abs(sum) < 8) return true;
      spent = true;
      const k = (at - top) / each, to = way > 0 ? Math.floor(k + 0.02) + 1 : Math.ceil(k - 0.02) - 1;
      glide.scrollTo(Math.min(end, Math.max(top, top + to * each)), { programmatic: false, duration: YEAR, easing: settle });
      return true;
    }
    if (spent && at > top - 2 && at < end + 2) { e.preventDefault(); return true; } // what is left of the scroll that came to the last of them
    const edge = way > 0 ? top : end;
    if ((at - edge) * way >= -1 || (at + by - edge) * way <= 0) return false;
    spent = true;
    e.preventDefault();
    glide.scrollTo(edge, { programmatic: false, lerp: glide.options.lerp });
    return true;
  };
  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey || taken(e)) return;
    const dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1);
    if (!dy || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    flung = false;
    if (stroke.next(dy, e.timeStamp)) { spent = false; sum = 0; }
    if (busy() || finger?.ours) { spent = true; e.preventDefault(); return; }
    const shelf = stopY(SHELF), y = run ? stopY(run.to) : window.scrollY, ahead = run ? y : glide?.targetScroll ?? y;
    if (!spent && inList(e, dy)) return;
    if (y > shelf + 1 && yearly(e, dy, ahead)) return;
    if (y > shelf + 1 && (dy > 0 || ahead > shelf + 1)) {
      // free; but coming up, a scroll ends at the shelf, and the posters are for the next one
      if (ahead + dy > shelf) return;
      spent = true;
      e.preventDefault();
      if (glide) glide.scrollTo(shelf, { programmatic: false, lerp: glide.options.lerp }); else write(shelf);
      return;
    }
    if (!spent && !run && dy > 0 && y >= shelf - 1) return; // on down the page
    e.preventDefault();
    if (spent || y > shelf + 8 || (run && dy > 0 && y >= shelf - 1)) return; // it is still on its way to the shelf
    sum += dy;
    if (Math.abs(sum) < 8) return; // a finger laid on a trackpad is not a scroll
    spent = true;
    turn(sum);
  };

  // ── keys ──
  const key = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || taken(e)) return;
    const on = e.target as Element, space = e.key === " ";
    if (on.closest?.('input, textarea, select, [role="combobox"]') || (space && on.closest?.("button, a, summary"))) return;
    const way = e.key === "ArrowDown" || e.key === "PageDown" || (space && !e.shiftKey) ? 1 : e.key === "ArrowUp" || e.key === "PageUp" || space ? -1 : 0;
    const shelf = stopY(SHELF), y = run ? stopY(run.to) : window.scrollY, by = way * (e.key.startsWith("Arrow") ? 100 : window.innerHeight * 0.9);
    if (e.key === "Home" && y <= shelf + 1) { e.preventDefault(); go(0); return; }
    if (!way || inList(e, way)) return;
    if (y > shelf + 1) {
      spent = false; // each press is a scroll of its own
      sum = 0;
      if (yearly(e, by, glide?.targetScroll ?? y) || (glide?.targetScroll ?? y) + by > shelf) return;
      e.preventDefault();
      if (glide) glide.scrollTo(shelf, { programmatic: false, lerp: glide.options.lerp }); else write(shelf);
      return;
    }
    if (!run && way > 0 && y >= shelf - 1) return;
    e.preventDefault();
    if (!busy() && !(way > 0 && y >= shelf - 1)) turn(way);
  };

  // ── a finger: the poster follows it, and goes on to the next or back once it lets go ──
  interface Finger { x: number; y: number; ours: boolean | null; still: boolean; from: number; base: number; p: number; v: number; at: number }
  let finger: Finger | null = null, flung = false; // `flung`: the browser is carrying the page on after a swipe of its own
  const letGo = () => {
    const f = finger;
    finger = null;
    if (!f?.ours) { flung = !!f; return; }
    if (f.still) { if (!run) go(f.base); return; }
    const far = f.p - f.from, way = Math.sign(far);
    const on = way && f.v * way > -0.15 && (Math.abs(far) > 0.05 || Math.abs(f.v) > 0.35);
    go(Math.min(SHELF, Math.max(0, on ? f.base + way : f.base)), f.v);
  };
  const touch = (e: TouchEvent) => {
    const t = e.touches[0];
    if (e.type === "touchend" || e.type === "touchcancel") { if (!e.touches.length) letGo(); return; }
    if (e.type === "touchstart") {
      flung = false;
      if (glide?.isScrolling === "smooth") glide.reset(); // a finger stops the page
      finger = e.touches.length > 1 || taken(e) ? null : { x: t.clientX, y: t.clientY, ours: null, still: false, from: 0, base: 0, p: 0, v: 0, at: e.timeStamp };
      return;
    }
    const f = finger;
    if (!f || f.ours === false) return;
    if (e.touches.length > 1) { letGo(); return; }
    const dx = t.clientX - f.x, dy = t.clientY - f.y;
    if (f.ours === null) {
      const y = window.scrollY, shelf = stopY(SHELF), across = Math.abs(dx) > Math.abs(dy);
      if (Math.hypot(dx, dy) < 3) {
        if (dy > 1 && Math.abs(y - shelf) <= 1 && e.cancelable) e.preventDefault(); // or the browser has it before it is clear whose it is
        return;
      }
      f.ours = !!run || (y < shelf - 1 ? across || y > 1 || dy < 0 : y <= shelf + 1 && !across && dy > 0 && !inList(e, -1));
      if (!f.ours) return;
      f.still = across; // a book is being turned in the hand
      f.base = run ? run.to : Math.round(here());
      f.p = f.from = here();
      f.y = t.clientY;
      if (!across) { run = null; glide?.reset(); }
    }
    if (e.cancelable) e.preventDefault();
    if (f.still) return;
    const p = Math.min(SHELF, f.base + 1, Math.max(0, f.base - 1, f.from + ((f.y - t.clientY) / window.innerHeight) * 1.1));
    f.v += ((p - f.p) / Math.max(4, e.timeStamp - f.at) * 1000 - f.v) * 0.5;
    f.at = e.timeStamp;
    f.p = p;
  };

  // ── whatever else moves the page: its scrollbar, a swipe from further down, a change of size ──
  let idle = 0, seen = window.scrollY, rest: number | null = null;
  let down = false; // a finger is on the page, and the browser moves it
  const settleDown = () => {
    if (S.mode !== "home" || run || finger || stops) return;
    if (down) { idle = window.setTimeout(settleDown, 160); return; } // not under a finger
    if (glide?.isScrolling === "smooth") { idle = window.setTimeout(settleDown, 120); return; }
    const y = window.scrollY, p = here(), i = Math.round(p);
    rest = Math.abs(y - stopY(i)) <= 2 ? i : null;
    if (rest === null && y < stopY(SHELF)) go(i);
  };
  const moved = () => {
    const y = window.scrollY, was = seen, shelf = stopY(SHELF);
    seen = y;
    clearTimeout(idle);
    if (y > shelf + 2) rest = null; // or a change of size would bring it back there: on a phone, its address bar sliding away
    if (S.mode !== "home" || run) return;
    if (flung && was > shelf && y < shelf) {
      // it would fly past the shelf and the posters: catch it here
      flung = false;
      root.style.overflowY = "hidden";
      requestAnimationFrame(() => requestAnimationFrame(() => { root.style.overflowY = ""; }));
      go(SHELF);
      return;
    }
    if (y <= shelf + 2) idle = window.setTimeout(settleDown, 160);
  };
  let wide = window.innerWidth;
  const resized = () => {
    const same = window.innerWidth === wide;
    wide = window.innerWidth;
    if (NATIVE && same) return; // only the address bar: nothing on the page has moved
    if (S.mode === "home" && !run && rest !== null) write(stopY(rest));
  };
  idle = window.setTimeout(settleDown, 160);

  // A listener that may hold the page back makes the browser wait for it at the start of every swipe.
  // The posters and the shelf need that; further down a swipe is the browser's own, from its first pixel.
  const TOUCHES = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
  let holds: boolean | null = null;
  const hold = (on: boolean) => {
    if (on === holds) return;
    holds = on;
    for (const type of TOUCHES) { window.removeEventListener(type, touch); window.addEventListener(type, touch, { passive: !on }); }
  };

  // ── the browser turns the posters: whether the stops are in force ──
  let since = 0, place = -1; // when the page last moved, and where to
  let free = false; // `free`: nothing lies ahead of this swipe that it may not run past
  let back = false; // and this one comes back up towards it
  let start: { finger: number; page: number } | null = null; // where a swipe began, until it is clear which way it goes
  /** For a finger: leaves only the stops next to `at`, as Chrome's engine lets the hardest swipes run past the others in spite of
      `scroll-snap-stop`. Without `at` all are back, and whatever else moves the page, a screen reader or a link, goes through them
      to where it was going. Safari keeps to them by itself, and must be left alone: it knows the stop it is on by its number, and
      with one taken out before it, it went on to the next poster as soon as a finger touched the third. */
  let few = false;
  const only = (at?: number) => {
    if (APPLE || (at === undefined && !few)) return;
    few = at !== undefined;
    let i = -1;
    document.querySelectorAll<HTMLElement>(".stop").forEach((el) => {
      if (!el.classList.contains("stop-fine")) i++; // those belong to the stretch before them
      el.style.scrollSnapAlign = at !== undefined && Math.abs(i - at) > 1 ? "none" : "";
    });
  };
  /** Which of the stops the page is at: the posters and the shelf, all the page down to his years, each of them, and all that comes after. */
  const spot = (y: number) => {
    const s = years();
    if (y <= stopY(SHELF) + 2) return Math.round(here());
    if (!s || y < s.top - 2) return SHELF + 1;
    return SHELF + 2 + (y > s.end + 2 ? STEPS.count + 1 : Math.round((y - s.top) / s.each));
  };
  /** Whether a swipe that begins at `y` comes to a place it may not run past: the shelf, or the first of his years or the last, if they are near enough to be reached. */
  const caught = (y: number, down: boolean) => {
    const s = years(), shelf = stopY(SHELF), far = 5 * winPx();
    if (down) return y < shelf - 2 || (!!s && y > s.top - far && y < s.end - 2);
    return y < shelf + far || (!!s && y > s.top + 2 && y < s.end + far);
  };
  const pressed = (e: TouchEvent) => {
    down = e.touches.length > 0;
    if (S.mode !== "home") return;
    if (e.type === "touchmove" && start) {
      const by = e.touches[0].clientY - start.finger, below = start.page > stopY(SHELF) + 2;
      if (Math.abs(by) < 2) return;
      free = !caught(start.page, by < 0);
      back = !free && by > 0 && spot(start.page) === SHELF + 1;
      start = null;
      if (free) snap(false); else if (below && !run) snap(true); // at once: a quick flick is over before the next frame
    }
    if (e.type !== "touchstart") return;
    free = back = false;
    start = { finger: e.touches[0].clientY, page: window.scrollY };
    if (glide?.isScrolling === "smooth") glide.reset(); // a finger stops the page
    run = null;
    only(spot(window.scrollY)); // this swipe can end next door or here, however hard it is
  };
  const watch = (now: number) => {
    const y = window.scrollY, shelf = stopY(SHELF);
    if (y !== place) { place = y; since = now; }
    const calm = !down && now - since > 200;
    if (S.mode !== "home" || run || glide?.isScrolling === "smooth") return snap(false);
    if (calm) free = false;
    if (free) return snap(false);
    if (y > shelf + 2 && calm && back) {
      back = false;
      if (y < shelf + winPx() * 0.15) { // it ran out just short of the shelf: bring it the rest of the way
        snap(false);
        if (glide) glide.scrollTo(shelf, { programmatic: false, lerp: glide.options.lerp }); else write(shelf);
        return;
      }
    }
    if (y > shelf + 2 && calm) only(); // now, and not under the next finger: that would be too late for a quick one
    const s = years();
    if (s && y > s.top - 2 && y < s.end + 2) { // on one of his years the stops stay in force, as they do on a poster
      const at = s.top + Math.round((y - s.top) / s.each) * s.each, there = Math.abs(y - at) <= 2;
      if (calm && there) snap(true);
      else if (calm && !stops) glide?.scrollTo(at, { programmatic: false, lerp: glide.options.lerp }); // something else brought it here, and left it between two
      return;
    }
    if (y > shelf + 2) return snap(!calm && !start); // read in peace; in force as soon as a swipe goes back up, so that it ends at the shelf
    const i = Math.round(here()), there = Math.abs(y - stopY(i)) <= 2;
    if (!there) return;
    if (calm) rest = i;
    if (calm || !stops) only();
    snap(true); // from anywhere else it would jump: `settleDown` brings it here first
  };
  if (NATIVE) for (const type of TOUCHES) window.addEventListener(type, pressed, { passive: true });
  else hold(true);
  window.addEventListener("wheel", wheel, { capture: true, passive: false });
  window.addEventListener("keydown", key);
  window.addEventListener("scroll", moved, { passive: true });
  window.addEventListener("resize", resized);
  return {
    frame(now) {
      const real = Math.max(0, (now - last) / 1000), dt = step(real, lately);
      last = now;
      lately = real;
      if (NATIVE) watch(now);
      else if (!finger) hold(S.mode === "home" && (!!run || window.scrollY <= stopY(SHELF) + 2));
      if (finger?.ours && !finger.still) write(panelY(finger.p));
      if (!run) return;
      run.k = clamp01(run.k + dt / run.time);
      if (run.k < 1) { write(panelY(run.from + (run.to - run.from) * run.ease(run.k))); return; }
      rest = run.to;
      write(stopY(run.to));
      run = null;
      glide?.reset();
    },
    reach(y) {
      if (window.scrollY > stopY(SHELF) + 1) return false;
      for (let i = 0; i <= SHELF; i++) if (Math.abs(stopY(i) - y) < 2) { go(i); return true; }
      return false;
    },
    halt() { run = null; finger = null; snap(false); },
    stop() {
      clearTimeout(idle);
      snap(false);
      for (const type of TOUCHES) window.removeEventListener(type, pressed);
      window.removeEventListener("wheel", wheel, { capture: true });
      window.removeEventListener("keydown", key);
      for (const type of TOUCHES) window.removeEventListener(type, touch);
      window.removeEventListener("scroll", moved);
      window.removeEventListener("resize", resized);
    },
  };
}
