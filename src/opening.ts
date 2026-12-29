// ─── The opening ────────────────────────────────────────────────────────────
// What is seen while the 3D books are got ready. It is drawn by index.html, before any of this code is
// here; from here it learns how far things are, and when to go. It lasts as long as the first books take:
// quick where they are quick, and never so long that somebody waits for a slow graphics card.
const box = document.getElementById("opening"), root = document.documentElement;

/** How long it takes to play, and so the least it stays; when it goes with the first book alone; and when
    without any: in ms from the moment it started. */
const PLAYS = 1850, ENOUGH = 3200, AT_MOST = 4600;
/** How long it takes to go, in ms, and when so much of the page is seen that it can be moved. */
const LEAVING = 1250, FREE = 650;

/** The books of the four posters. */
const ALL = 4;

let books = 0, hurried = false;
let leave = () => {}, go = () => {};
export const opening = {
  /** It is on the screen, and the site waits behind it. */
  on: !!box && root.hasAttribute("data-opening"),
  /** It begins to go: now the site's own entrance may start. */
  left: new Promise<void>((r) => { leave = r; }),
  /** It is gone. */
  gone: new Promise<void>((r) => { go = r; }),
  /** One more book can be shown. */
  book() { books++; },
  /** There is nothing more to wait for. */
  all() { books = ALL; },
};

if (opening.on && box) {
  root.dataset.opened = root.dataset.opening; // which one it was, for `?try`
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // nothing behind it is to be moved unseen
  const hold = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); };
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape" || e.key === "Enter" || e.key === " ") hurried = true;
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
  const end = () => {
    free();
    box.remove();
    for (const a of ["data-opening", "data-ready"]) root.removeAttribute(a);
    for (const v of ["--o-g", "--o-i", "--o-star"]) root.style.removeProperty(v);
    go();
  };
  const own = (window as unknown as { OPENING?: { at?: number } }).OPENING;
  const watch = () => {
    // it starts when it is painted; the shelf also waits for the picture of the books
    const t = own?.at ? performance.now() - Math.max(own.at, performance.getEntriesByType("paint")[0]?.startTime ?? 0) : 0;
    if ((t < PLAYS && !hurried) || (books < ALL && t < (books ? (hurried ? 0 : ENOUGH) : AT_MOST))) { setTimeout(watch, 60); return; }
    opening.on = false;
    root.toggleAttribute("data-ready", true); // the page has its own colour again
    leave();
    // two frames for the first book to be drawn where it starts from, and then off
    requestAnimationFrame(() => requestAnimationFrame(() => { box.toggleAttribute("data-leave", true); setTimeout(free, FREE); setTimeout(end, still ? 320 : LEAVING); }));
  };
  requestAnimationFrame(watch);
} else { leave(); go(); }
