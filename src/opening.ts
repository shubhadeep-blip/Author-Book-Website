// ─── The opening ────────────────────────────────────────────────────────────
// What is seen while the 3D books are got ready. It is drawn by index.html, before any of this code is
// here; from here it learns how far things are, and when to go. It lasts as long as the first books take:
// quick where they are quick, and never so long that somebody waits for a slow graphics card.
const box = document.getElementById("opening"), root = document.documentElement;

/** What the script in index.html leaves behind: when it started, the way of its books, and how to end it. */
const own = (window as unknown as { OPENING?: { at?: number; run?: Animation; close?: () => void } }).OPENING;

/** How much of its way the last book has come, before the marks may close on it; when it goes with the
    first book alone; and when without any: in ms from the moment it started. */
const COMES = 1380, ENOUGH = 3200, AT_MOST = 6000;
/** How long the marks take to close; how long the frame takes to open, as `--leaving`; and when so much
    of the page is seen that it can be moved. */
const CLOSING = 460, LEAVING = 1250, FREE = 700;

/** The books of the four posters. */
const ALL = 4;

let books = 0, hurried = false;
let leave = () => {}, go = () => {};
export const opening = {
  /** It is on the screen, and the site waits behind it. */
  on: !!box && root.hasAttribute("data-opening"),
  /** It was there, and the first poster comes out of it. */
  played: false,
  /** It begins to go: now the site's own entrance may start. */
  left: new Promise<void>((r) => { leave = r; }),
  /** It is gone. */
  gone: new Promise<void>((r) => { go = r; }),
  /** One more book can be shown. */
  book() { books++; },
  /** There is nothing more to wait for. */
  all() { books = ALL; },
  /** Where its last cover lies, in px of the window: the middle of it, and how tall it is. The 3D book starts from there. */
  place: null as { x: number; y: number; tall: number } | null,
  /** Without 3D: the printed cover on the first poster, which its own turns into. */
  flat: null as (() => HTMLElement | null | undefined) | null,
};

if (opening.on && box && own) {
  opening.played = true;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // nothing behind it is to be moved unseen
  const hold = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); };
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape" || e.key === "Enter" || e.key === " ") hurry();
    if (e.key !== "Tab" && !e.ctrlKey && !e.metaKey) hold(e);
  };
  const hurry = () => { hurried = true; }; // a tap says: enough
  box.addEventListener("pointerdown", hurry);
  window.addEventListener("wheel", hold, { capture: true, passive: false });
  window.addEventListener("keydown", key, { capture: true });
  const free = () => {
    window.removeEventListener("wheel", hold, { capture: true });
    window.removeEventListener("keydown", key, { capture: true });
    box.style.pointerEvents = "none";
  };
  const end = (print?: HTMLElement | null) => {
    free();
    if (print) print.style.visibility = "";
    box.remove();
    for (const a of ["data-opening", "data-ready"]) root.removeAttribute(a);
    for (const v of ["--o-g", "--o-i"]) root.style.removeProperty(v);
    go();
  };
  let leaving = LEAVING;
  const off = () => {
    const print = still ? null : opening.flat?.(), r = box.querySelector(".o-star > b")!.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (print) {
      const to = print.getBoundingClientRect(), lean = getComputedStyle(print).rotate;
      box.style.setProperty("--to", `translate(${to.left + to.width / 2 - x}px, ${to.top + to.height / 2 - y}px) rotate(${lean === "none" ? "0deg" : lean}) scale(${print.offsetHeight / r.height})`);
      print.style.visibility = "hidden"; // one of them is enough
    } else if (books && !still) opening.place = { x, y, tall: r.height };
    opening.on = false;
    root.toggleAttribute("data-ready", true); // the page has its own colour again
    leave();
    // two frames for the first book to be drawn where the cover lies, and then off
    requestAnimationFrame(() => requestAnimationFrame(() => {
      box.dataset.leave = print ? "flat" : books || still ? "" : "alone";
      setTimeout(free, FREE);
      setTimeout(end, still ? 320 : leaving, print);
    }));
  };
  const watch = () => {
    if (hurried && own.run?.playbackRate === 1) { // the rest of it goes by quickly
      own.run.updatePlaybackRate(4);
      leaving *= 0.7;
      box.style.setProperty("--leaving", `${leaving}ms`);
    }
    const t = own.at ? performance.now() - own.at : 0, come = own.run?.currentTime as number | null;
    if (!t || (come ?? COMES) < (still ? 500 : COMES) || (books < ALL && t < (books ? (hurried ? 0 : ENOUGH) : AT_MOST))) { setTimeout(watch, 40); return; }
    own.close?.();
    setTimeout(off, still ? 360 : hurried ? CLOSING * 0.6 : CLOSING);
  };
  requestAnimationFrame(watch);
} else { opening.on = false; leave(); go(); }
