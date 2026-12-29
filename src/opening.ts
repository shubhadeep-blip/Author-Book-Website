// ─── The opening ────────────────────────────────────────────────────────────
// What is seen while the 3D books are got ready. It is drawn by index.html, before any of this code is
// here; from here it learns how far things are, and when to go. It lasts as long as the first books take:
// quick where they are quick, and never so long that somebody waits for a slow graphics card.
const box = document.getElementById("opening"), root = document.documentElement;

/** What the script in index.html leaves behind: when it started, the way of its books, and how to end it. */
const own = (window as unknown as { OPENING?: { bn: boolean; row: boolean; at?: number; run?: Animation; close?: () => void } }).OPENING;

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
  /** Its books came from the right, and his name flies up to the header. */
  row: !!own?.row,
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
  /** His name goes from above the cover to its place in the header, and on the way its letters become the ones it has there. It is seen
      twice: dark on the ground, inside the piece of it that is drawn upwards, and light in the header itself, which lies under that
      piece. Both make the same way at the same pace, so it changes its colour exactly where the edge of the frame goes over it. */
  const fly = () => {
    const mono = box.querySelector<HTMLElement>(".o-name")!, there = document.querySelector<HTMLElement>(".head .name"), sky = box.querySelector<HTMLElement>(".o-n")!;
    const text = there?.firstChild;
    if (!there || !(text instanceof Text) || !there.offsetWidth) return;
    const all = text.data, letters = own.bn ? [all] : [...all]; // Bengali is never taken apart
    /** Where each letter stands, from the middle of the word: its middle, and its left edge. */
    const slots = (t: Text) => {
      const range = document.createRange(), at = (a: number, b: number) => { range.setStart(t, a); range.setEnd(t, b); return range.getBoundingClientRect(); };
      const w = at(0, t.length), mid = w.left + w.width / 2;
      return { mid, y: w.top + w.height / 2, wide: w.width, each: letters.map((l, i) => { const q = own.bn ? w : at(i, i + l.length); return { mid: q.left + q.width / 2 - mid, left: q.left }; }) };
    };
    const a = slots(mono.firstChild as Text), b = slots(text), look = getComputedStyle(there), box2 = there.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(mono).fontSize), size2 = parseFloat(look.fontSize), k = own.bn ? a.wide / b.wide : size / size2; // the two typefaces are sisters: the same size is the same height
    const dark = document.createElement("span");
    dark.className = "o-fly";
    dark.lang = there.lang;
    Object.assign(dark.style, { left: `${box2.left}px`, top: `${b.y - box2.height / 2}px`, width: `${box2.width}px`, height: `${box2.height}px`, lineHeight: `${box2.height}px`, transformOrigin: `${b.mid - box2.left}px 50%`,
      fontFamily: look.fontFamily, fontSize: look.fontSize, fontWeight: look.fontWeight, fontStretch: look.fontStretch, letterSpacing: look.letterSpacing, wordSpacing: look.wordSpacing });
    const set = (into: HTMLElement) => letters.map((l) => { const s = document.createElement("s"); s.textContent = l === " " ? "\u00a0" : l; into.append(s); return s; });
    const news = set(dark);
    news.forEach((s, i) => { s.style.left = `${b.each[i].left - box2.left}px`; s.style.opacity = "0"; }); // or it is seen up there for a moment before it starts
    mono.textContent = "";
    const olds = set(mono);
    sky.append(dark);
    // the heavy Bengali letters are narrower, so at one width they are taller: they grow to that from the line they hang from (a third of their size above the middle), which `dy` lays on the other
    const high = own.bn ? (size / (size2 * k)) * 0.96 : 1;
    const dx = a.mid - b.mid, dy = a.y - b.y + (own.bn ? size2 * k * 0.328 - size * 0.309 : 0), up = sky.offsetHeight, from = `translate(${dx}px, ${dy}px) scale(${k})`;
    dark.style.transform = from;
    const go = (el: HTMLElement, one: string, two: string) => el.animate([{ transform: one, easing: "cubic-bezier(0.72, 0, 0.16, 1)" }, { transform: two }], { duration: leaving, fill: "both" });
    return () => {
      go(dark, from, `translate(0px, ${up}px) scale(1)`); // what carries it goes up by as much
      go(there, from, "translate(0px, 0px) scale(1)").finished.then((m) => m.cancel(), () => {});
      box.style.setProperty("--home", `translate(${-dx}px, ${-dy}px) scale(${1 / k})`);
      const turn = leaving * 0.32;
      letters.forEach((_, i) => {
        const by = a.each[i].mid - b.each[i].mid * k; // from its place in one word to its place in the other
        olds[i].animate([{ transform: "translateX(0px) scaleY(1)", opacity: 1, easing: "ease-in-out" }, { opacity: 1, offset: 0.3 }, { opacity: 0, offset: 0.75 }, { transform: `translateX(${-by}px) scaleY(${1 / high})`, opacity: 0 }], { duration: turn, fill: "both" });
        news[i].animate([{ transform: `translateX(${by / k}px) scaleY(${high})`, opacity: 0, easing: "ease-in-out" }, { opacity: 1, offset: 0.65 }, { transform: "translateX(0px) scaleY(1)", opacity: 1 }], { duration: turn, fill: "both" });
      });
    };
  };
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
    const away = opening.row && !still ? fly() : undefined;
    // two frames for the first book to be drawn where the cover lies, and then off
    requestAnimationFrame(() => requestAnimationFrame(() => {
      away?.();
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
