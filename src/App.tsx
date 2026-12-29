import { Component, Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Lenis from "lenis";
import { BOOKS, FEATURED, SET, SITE, arranged, bookBySlug, canSell, groupOf, heft, roomById, type Arrange, type Format, type RoomId } from "./site.config";
import { useAccount } from "./account";
import { S, TOUCH, VIEW_H, onePage, winPx, type BookPageView, type HomeView, type Mode, type Stroke } from "./stageState";
import { STACK, dragBy, letGo, pickUp, row } from "./play";
import { DECK, LAST, PINNED, SECTION, heroRestY, reportAgain, shelfRestY, showBook, snapScroll, tick } from "./motion";
import { opening } from "./opening";
import { onePerScroll, type Turner } from "./turner";
import { FOLIOS, SPREADS, TITLE_PAGE, printAhead } from "./textures";
import { SECTIONS, lit, type Ink } from "./ink";
import { Try } from "./try";
import { isOnAir, justTurnedTen, lampChoice, setLampChoice, useClock, type Light } from "./clock";
import { LangContext, digits, type Lang } from "./i18n";
import { sound } from "./audio";
import { light as lampLight } from "./lamplight";
import * as trail from "./trail";
import Deck from "./components/Deck";
import { NO_DEDICATION, written, type Dedication } from "./components/DedicationForm";
import { Header, OnAir, Search, type SectionId } from "./components/Chrome";
import { Arrow } from "./components/Icons";
import OpenControls, { FlatPages } from "./components/OpenControls";
import { useLow } from "./components/Reveal";
import Home from "./views/Home";
import Detail from "./views/Detail";
import Cart from "./views/Cart";
import Checkout, { type Order } from "./views/Checkout";
import Account from "./views/Account";
import Tonight, { NotFound } from "./views/Tonight";

export interface CartItem {
  key: string;
  slug: string;
  format: Format;
  qty: number;
  inscription?: string;
}

type Route = { name: "home" } | { name: "cart" } | { name: "checkout" } | { name: "account" } | { name: "tonight" } | { name: "lost" } | { name: "book"; slug: string; page?: number };

function parseHash(hash = window.location.hash): Route {
  const h = hash.replace(/^#/, "");
  const m = h.match(/^\/book\/([\w-]+)(?:\/page\/(\d+))?$/);
  if (m && BOOKS.some((b) => b.slug === m[1]))
    return { name: "book", slug: m[1], page: m[2] ? Math.min(FOLIOS, Math.max(1, parseInt(m[2], 10))) : undefined };
  return h === "" || h === "/" ? { name: "home" } : h === "/cart" ? { name: "cart" } : h === "/checkout" ? { name: "checkout" } : h === "/account" ? { name: "account" } : h === "/tonight" ? { name: "tonight" } : { name: "lost" };
}
/** What the way back is called: where the visitor came from or, on a page opened by its address, the page it belongs to. */
function whence(lang: Lang): string {
  const last = trail.before(), here = parseHash(), bn = lang === "bn";
  const to = last ? parseHash(last.hash) : here.name === "book" && here.page ? { ...here, page: undefined } : here.name === "checkout" ? ({ name: "cart" } as const) : ({ name: "home" } as const);
  if (to.name === "cart") return bn ? "কার্টে ফিরুন" : "Back to the cart";
  if (to.name === "checkout") return bn ? "চেকআউটে ফিরুন" : "Back to checkout";
  if (to.name === "account") return bn ? "অ্যাকাউন্টে ফিরুন" : "Back to your account";
  if (to.name === "tonight") return bn ? "আজ রাতের গল্পে ফিরুন" : "Back to tonight’s story";
  if (to.name === "book") {
    if (to.page) return bn ? "পাতায় ফিরুন" : "Back to the pages";
    const { title } = bookBySlug(to.slug);
    return bn ? `‘${title.bn}’ বইটায় ফিরুন` : `Back to ${title.en}`;
  }
  const books = to.name === "lost" || !last?.id || last.id === "shelf";
  return books ? (bn ? "বইয়ের কাছে ফিরুন" : "Back to the books") : bn ? "প্রথম পাতায় ফিরুন" : "Back to the home page";
}
const modeOf = (r: Route): Mode => (r.name === "book" ? (r.page ? "open" : "detail") : r.name === "home" || r.name === "cart" ? r.name : "page");

/** localStorage-backed state. */
function useStored<T>(key: string, initial: T) {
  const [v, set] = useState<T>(() => {
    try {
      const s = localStorage.getItem(key);
      return s ? (JSON.parse(s) as T) : initial;
    } catch { return initial; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage unavailable */ } }, [key, v]);
  return [v, set] as const;
}

const glOK = (() => {
  try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; }
})();
/** The 3D books are fetched beside the page, so its words never wait for them. */
const stage = glOK ? import("./components/Stage") : null;
stage?.catch(() => {}); // `Guard` sees to it
const Stage = lazy(() => stage!);
/** Without 3D books there is nothing to wait for: the opening's last cover becomes the printed one on the poster. */
const flatOpening = () => {
  opening.all();
  opening.flat = () => DECK.panels.get(S.front ?? "")?.querySelector<HTMLElement>(".flat-cover");
};
/** Where the 3D books cannot be had, or fail, the page goes on with flat covers. */
class Guard extends Component<{ onFail: () => void; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/**
 * What stays in the window while the page is scrolled, and then leaves with it. With a mouse it is fixed,
 * and `tick()` moves it in step with the page. Under a finger it lies on a stretch of the page that is as
 * long as it is to stay: the browser holds it there, and carries it off, in the same moment as the rest.
 */
function Pinned({ mode, turning, children }: { mode: Mode; turning: boolean; children: ReactNode }) {
  const stay = mode === "home" ? SECTION * PINNED * 100 : mode === "detail" && turning ? 260 : 0;
  return <div className="pinned" data-mode={mode} style={TOUCH ? { height: `calc(${stay}svh + var(--win))` } : undefined}>{children}</div>;
}

/** Whether a book's own page has room for words on both sides of the book, and may move it. */
const ROOMY = "(min-width: 1024px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)";
function useRoomy() {
  const [roomy, set] = useState(() => window.matchMedia(ROOMY).matches);
  useEffect(() => {
    const mq = window.matchMedia(ROOMY), on = () => set(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return roomy;
}

/** Both move the page inside `tick()`, on the same beat as the books: one turns the posters, a book
    to a scroll; the other gives the wheel its weight on the rest of the page. */
let turner: Turner | null = null;
let glide: Lenis | null = null;
const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
function scrollTo(y: number, smooth: boolean) {
  if (smooth && turner?.reach(y)) return;
  turner?.halt();
  if (glide && smooth) {
    glide.resize();
    const screens = Math.abs(y - window.scrollY) / window.innerHeight, duration = Math.min(2.6, 0.9 + 0.22 * screens);
    if (screens > 1.5) sound.hush(duration * 0.78);
    glide.scrollTo(y, { duration, easing: inOut });
    return;
  }
  sound.hush(0.35); // put down somewhere else, the page has passed nothing
  glide?.reset(); // or it would carry on from where it was
  window.scrollTo({ top: y, behavior: "instant" });
}
/** Where a section is best seen: at its top or, for a scene that plays out as it is scrolled, where it has. */
const topOf = (id: string) => {
  const el = document.getElementById(id);
  if (!el) return 0;
  const top = el.getBoundingClientRect().top + window.scrollY;
  if (!el.dataset.rest) return Math.ceil(top + Math.max(0, parseFloat(getComputedStyle(el).paddingTop) - window.innerHeight * 0.14)); // no more air than it needs
  return Math.ceil(top + Math.max(0, el.offsetHeight - winPx()) * Number(el.dataset.rest));
};
/** The ink of a part of the home page, by the name it gives itself in `data-ground`. */
function groundInk(name: string, night: boolean): Ink | null {
  const [kind, id] = name.split(":");
  if (kind === "room") return lit(roomById(id as RoomId), night);
  if (kind === "book") return lit(bookBySlug(id), night);
  if (!(kind in SECTIONS)) return null;
  const own = SECTIONS[kind as keyof typeof SECTIONS];
  return kind === "tonight" ? own : lit(own, night); // the hour there is their own
}
/** Which entry of the menu a part of the page belongs to. */
const placeOf = (ground: string): SectionId => (ground.startsWith("room") ? "rooms" : ground.startsWith("book") ? "listen" : ground === "set" ? "signed" : ground === "end" || ground === "desk" ? "footer" : (ground as SectionId));

/** The light on the page: the clock's, unless the lamp has been switched by hand. */
function useLight() {
  const air = useClock(isOnAir);
  const [hand, setHand] = useState(lampChoice);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const on = () => setHand(lampChoice()); // setting the clock hands the lamp back to it
    window.addEventListener("sa-clock", on);
    return () => window.removeEventListener("sa-clock", on);
  }, []);
  // ten o'clock, while the page is open: the light goes down over eight seconds
  const was = useRef(air);
  const falling = air && !was.current && !hand && justTurnedTen();
  useLayoutEffect(() => {
    was.current = air;
    if (!falling) return;
    setSlow(true);
    sound.strike();
    const t = setTimeout(() => setSlow(false), 9000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [air]);
  const light: Light = hand ?? (air ? "night" : "day");
  const choose = (l: Light | null) => { // null: the clock decides again
    setLampChoice(l); setHand(l); setSlow(false);
  };
  return { light, slow: slow || falling, choose };
}

export default function App() {
  const [lang, setLang] = useStored<Lang>("sa-lang", "en");
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return <LangContext.Provider value={lang}><Site lang={lang} setLang={setLang} /></LangContext.Provider>;
}

function Site({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  const [route, setRoute] = useState<Route>(parseHash);
  const [visit, setVisit] = useState(0); // counts navigations, so each one starts fresh
  const mode = modeOf(route);
  const { light, slow, choose } = useLight();
  const night = light === "night";
  useEffect(() => { if (night) lampLight([DECK.lamp, DECK.glow]); }, [night]);

  const [storedCart, setCart] = useStored<CartItem[]>("sa-cart", []);
  const cart = useMemo(() => storedCart.filter((i) => BOOKS.some((b) => b.slug === i.slug && canSell(b))), [storedCart]);
  const [strokes, setStrokes] = useStored<Record<string, Stroke[]>>("sa-strokes", {});
  const [soundOn, keepSound] = useStored("sa-sound", false);
  /** Switched on, it lets one page be heard at once. */
  const setSoundOn = (v: boolean) => { keepSound(v); sound.on = v; if (v) sound.greet(); };
  const [bookmarks, setBookmarks] = useStored<Record<string, number>>("sa-bookmarks", {});
  const [dedications, setDedications] = useState<Record<string, Dedication>>({});
  const dedicate = useCallback((slug: string, d: Dedication) => setDedications((m) => ({ ...m, [slug]: d })), []);

  const [home, setHome] = useState<HomeView>({ zone: "hero", hero: 0, released: false, ground: "" });
  const [bookPage, setBookPage] = useState<BookPageView>({ side: 0, released: false, gone: false });
  const [solid, setSolid] = useState(glOK); // the books are 3D ones
  const turning = useRoomy() && solid;
  const low = useLow();
  const [selected, setSelected] = useState(FEATURED[LAST]);
  const [arrange, setArrange] = useState<Arrange>("room");
  const order = useMemo(() => arranged(arrange), [arrange]);
  const [flat, setFlat] = useState(!solid);
  const [hl, setHl] = useState<null | "pink" | "yellow">(null);
  const [searching, setSearching] = useState(false);
  const [passed, setPassed] = useState({ down: false, off: false }); // which way the page last moved, and whether it has left its top
  const [stageReady, setStageReady] = useState(false);
  /** The book being travelled to on the home page. It is picked out as the page arrives. */
  const [aim, setAim] = useState<string | null>(null);

  const [ordered, setOrdered] = useState<Order | null>(null); // only while its thanks are on the screen
  useEffect(() => { if (route.name !== "checkout") setOrdered(null); }, [route.name]);

  const setDone = SET.slugs.every((slug) => cart.some((i) => i.slug === slug));
  const inHero = mode === "home" && home.zone === "hero";
  const current =
    route.name === "book" ? route.slug
    : route.name === "cart" ? (cart[0]?.slug ?? selected)
    : inHero ? FEATURED[home.hero] : selected;
  const book = bookBySlug(current);
  const page = route.name === "book" ? route.page ?? 1 : 1;
  const words = written(dedications[current] ?? NO_DEDICATION);

  // the latest values, for listeners that are attached once
  const live = useRef({ solid, route, mode, home, selected, order, soundOn, current, hl, aim, dedications });
  live.current = { solid, route, mode, home, selected, order, soundOn, current, hl, aim, dedications };

  // ── from a mouse to a finger, or back ──
  // A tablet put into its keyboard, or the phone view of a browser's tools: how the posters are moved was settled for
  // the other one when the page was loaded, and half of each does not work. The home page is loaded again, where nothing
  // typed can be lost by it; the visitor stays where they were.
  const me = useAccount();
  useEffect(() => {
    if (mode !== "home" || me) return;
    const mq = window.matchMedia("(pointer: coarse)"), on = () => { if (mq.matches !== TOUCH) location.reload(); };
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [mode, me]);

  // ── one-time setup ──
  useEffect(() => {
    history.scrollRestoration = "manual";
    window.addEventListener("pagehide", trail.keepPlace);
    if (!glOK) void opening.left.then(() => { S.live = true; }); // the covers are pictures, and already there
    if (!glOK) flatOpening();
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => {
      S.reduced = mq.matches;
      turner?.stop();
      glide?.destroy();
      glide = mq.matches ? null : new Lenis({ autoRaf: false, ...(TOUCH && { eventsTarget: document.createElement("i") }), /* a finger scrolls without it, and must not wait for it */ lerp: 0.1, virtualScroll: ({ event }) => !event.defaultPrevented, smoothKeyboard: true, allowNestedScroll: true, prevent: (el) => el.tagName === "DIALOG" || document.body.hasAttribute("data-scroll-locked") });
      turner = onePerScroll(glide);
      S.glide = (now) => { turner?.frame(now); glide?.raf(now); };
    };
    on();
    mq.addEventListener("change", on);
    S.onHome = (v) => {
      setHome(v);
      const { aim } = live.current;
      // the hand-over to the shelf always happens with the last featured book
      if (v.zone === "hero") {
        setSelected(FEATURED[LAST]);
        setArrange("room"); // the opening follows the rooms
        if (aim && FEATURED[v.hero] === aim) setAim(null);
      } else if (v.zone === "shelf" && aim) { setSelected(aim); setAim(null); }
    };
    S.onBookPage = setBookPage;
    // the visitor takes over: stop heading for the book
    const drop = () => { if (live.current.aim) setAim(null); };
    window.addEventListener("wheel", drop, { passive: true });
    window.addEventListener("touchmove", drop, { passive: true });
    let still = 0;
    const resize = () => {
      if (DECK.win) DECK.win.dataset.still = "1";
      clearTimeout(still);
      still = window.setTimeout(() => { delete DECK.win?.dataset.still; }, 250);
    };
    window.addEventListener("resize", resize);
    // the header makes way while the reader moves on, and comes back at the first move up
    let from = window.scrollY;
    const passing = () => {
      const y = window.scrollY, off = y > 24;
      const down = !off ? false : y > from + 6 ? true : y < from - 6 ? false : null;
      if (down !== null) from = y;
      setPassed((v) => (v.off === off && (down === null || v.down === down) ? v : { down: down ?? v.down, off }));
    };
    window.addEventListener("scroll", passing, { passive: true });
    return () => {
      window.removeEventListener("pagehide", trail.keepPlace);
      window.removeEventListener("scroll", passing);
      turner?.stop();
      glide?.destroy();
      glide = turner = S.glide = null;
      mq.removeEventListener("change", on);
      window.removeEventListener("wheel", drop);
      window.removeEventListener("touchmove", drop);
      window.removeEventListener("resize", resize);
      clearTimeout(still);
      S.onHome = S.onBookPage = () => {};
    };
  }, []);
  useEffect(() => {
    // the 3D stage runs the clock; until it is up, or where it cannot run, the page does
    let raf = 0;
    const loop = (t?: number) => { if (!S.staged) tick(t); raf = requestAnimationFrame(loop); };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);

  const stageUp = useCallback(() => setStageReady(true), []);
  const noStage = useCallback(() => {
    flatOpening();
    void opening.left.then(() => { S.live = true; });
    setSolid(false);
    setFlat(true);
  }, []);

  // ── moving between views ──
  const section = useRef<SectionId | null>(null);
  const was = useRef<{ mode: Mode; slug: string; y: number; zone: HomeView["zone"]; been: boolean } | null>(null);
  useEffect(() => {
    const on = () => {
      const { mode, current, home } = live.current;
      const old = was.current;
      trail.keepPlace();
      was.current = { mode, slug: current, y: mode === "home" ? window.scrollY : old?.y ?? 0, zone: mode === "home" ? home.zone : old?.zone ?? "hero", been: trail.follow() };
      setRoute(parseHash());
      setVisit((v) => v + 1);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  const go = (hash: string) => { window.location.hash = hash; };
  /** Change the page in place, without a new history entry. */
  const replace = (r: Route & { name: "book" }) => {
    trail.rename(`#/book/${r.slug}${r.page ? `/page/${r.page}` : ""}`);
    setRoute(r);
  };
  const viewBook = useCallback((slug: string) => go(`#/book/${slug}`), []);
  /** The next book along takes the place of this one: Back then leads out of the books, not through them all. */
  const beside = useCallback((dir: 1 | -1) => {
    const { order, current } = live.current, n = order.length;
    trail.swap(`#/book/${order[(order.indexOf(current) + dir + n) % n]}`);
  }, []);
  const openBook = useCallback((slug: string) => {
    const d = live.current.dedications[slug];
    go(`#/book/${slug}/page/${d && written(d) ? TITLE_PAGE : S.bookmark[slug] ?? 1}`);
  }, []);
  const goSection = useCallback((id: SectionId) => {
    const y = () => (id === "top" ? 0 : id === "shelf" ? shelfRestY() : topOf(id));
    if (live.current.mode === "home") scrollTo(y(), true);
    else { section.current = id; go("#/"); }
  }, []);
  /** Back to where the visitor came from; from a page opened by its address, up to the one it belongs to. */
  const back = useCallback(() => {
    const { route } = live.current;
    if (trail.before()) history.back();
    else trail.swap(route.name === "book" && route.page ? `#/book/${route.slug}` : route.name === "checkout" ? "#/cart" : "#/");
  }, []);
  /** To the books, on the home page. If that is where the visitor came from, it is the way back. */
  const goHome = useCallback(() => {
    const last = trail.before();
    if (last && parseHash(last.hash).name === "home") history.back(); else go("#/");
  }, []);

  // the stage learns about a change of view before the next frame is drawn
  const shown = useRef<{ mode: Mode | null; slug: string }>({ mode: null, slug: "" });
  useLayoutEffect(() => {
    const old = shown.current;
    shown.current = { mode, slug: current };
    S.page = page;
    if (mode === "home") {
      if (old.mode !== "home") { S.mode = mode; S.nav++; }
      return;
    }
    S.slug = current;
    if (old.mode !== mode || (mode === "open" && old.slug !== current)) {
      S.mode = mode;
      S.nav++;
    } else if (old.slug !== current) {
      const n = order.length;
      let d = order.indexOf(current) - order.indexOf(old.slug);
      if (d > n / 2) d -= n;
      if (d < -n / 2) d += n;
      showBook(current, d < 0 ? -1 : 1);
      if (mode === "detail") sound.shelf(d < 0 ? -1 : 1);
    }
  }, [mode, current, page, order]);

  // where each view starts
  useLayoutEffect(() => {
    let y = 0;
    const from = was.current, to = section.current;
    section.current = null;
    if (!from && !to) y = (trail.resumed() && trail.keptPlace()) || 0;
    else if (mode === "home") {
      if (to) y = to === "top" ? 0 : to === "shelf" ? shelfRestY() : topOf(to);
      else if (from && (from.mode === "detail" || from.mode === "open") && from.zone !== "below") {
        // back to the same book, on its painting or on the shelf
        const i = FEATURED.indexOf(from.slug);
        const shelf = i < 0 || from.zone !== "hero";
        setHome((h) => ({ ...h, zone: shelf ? "shelf" : "hero", hero: shelf ? LAST : i, released: false, ground: "" }));
        if (shelf) { setSelected(from.slug); S.selected = from.slug; }
        y = shelf ? shelfRestY() : heroRestY(i);
      } else if (from) y = (from.been && trail.keptPlace()) || from.y;
    } else if (from?.been && mode === "detail") y = trail.keptPlace() ?? 0;
    reportAgain();
    scrollTo(y, false);
    snapScroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visit]);

  useEffect(() => { if (mode !== "open") setHl(null); }, [mode]);
  sound.on = soundOn;
  const before = useRef(mode);
  useEffect(() => {
    const from = before.current, zone = was.current?.zone;
    before.current = mode;
    if (from === mode) return;
    if (mode === "open") sound.open(S.reduced);
    else if (from === "open") sound.close();
    else if (mode === "detail") { if (from === "home" && zone === "hero") sound.lift(); else sound.pull(); } // from its poster it is already in front
    else if (mode === "home" && from === "detail" && zone === "shelf") sound.tuck();
    else if (mode === "cart" && cart.length && (!solid || S.reduced)) sound.laid(); // otherwise each is heard as it comes to lie there: `Book.tsx`
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  // on its own page it is turned in the hand as the page is scrolled
  const face = useRef({ slug: current, side: 0 });
  useEffect(() => {
    const was = face.current;
    face.current = { slug: current, side: bookPage.side };
    if (mode === "detail" && turning && was.slug === current && was.side !== bookPage.side) sound.handled();
  }, [mode, current, turning, bookPage.side]);
  useEffect(() => { if (mode === "open" && stageReady) return printAhead(book); }, [mode, book, stageReady]);

  /** Pick a book out on the shelf, from anywhere on the site. */
  const showOnShelf = (slug: string) => {
    setFlat(!solid);
    if (mode === "home" && home.zone === "shelf") setSelected(slug);
    else setAim(slug);
    goSection("shelf");
  };
  /** To the book before or the one after, on the shelf or on a book's own page. */
  const step = (dir: 1 | -1) => (mode === "home" ? select(dir) : beside(dir));

  /** The paintings about to be needed: this book's, and those of the books one step away. */
  const near = useMemo(() => {
    const i = order.indexOf(current), n = order.length;
    return [current, order[(i + 1) % n], order[(i - 1 + n) % n]].join();
  }, [order, current]);

  // ── what the stage reads ──
  S.night = night;
  S.slow = slow;
  S.room = book.room;
  S.order = order;
  S.groups = order.map((slug) => groupOf(bookBySlug(slug), arrange).id);
  S.selected = selected;
  S.front = mode === "home" || mode === "detail" ? current : null;
  S.flatShelf = flat;
  S.turning = turning;
  S.hl = hl;
  S.bookmark = bookmarks;
  S.inscription = words;
  const inCartSlugs = [...new Set(cart.map((i) => i.slug))];
  S.cart = setDone ? [...SET.slugs, ...inCartSlugs.filter((s) => !SET.slugs.includes(s))] : inCartSlugs;
  S.slipcase = setDone;
  useEffect(() => {
    S.strokes = mode === "open" ? strokes[current] ?? [] : [];
    S.strokesTick++;
  }, [strokes, mode, current]);

  // ── colour ──
  const room = roomById(book.room);
  const { bg, ink, pop } =
    route.name === "checkout" || route.name === "account" ? lit(SECTIONS.end, night)
    : mode === "page" ? SECTIONS.tonight
    : (mode === "home" && groundInk(home.ground, night)) || lit(mode === "home" && home.zone !== "hero" ? room : book, night);
  const ground = useRef("");
  useLayoutEffect(() => {
    const root = document.documentElement;
    // from one genre to the next every page in sight has inks of its own, and a phone is spared fading what lies behind them
    root.toggleAttribute("data-leaf", TOUCH && ground.current !== home.ground && [ground.current, home.ground].every((g) => g.startsWith("room")));
    ground.current = home.ground;
    root.toggleAttribute("data-slow", slow);
    root.dataset.light = light;
    root.toggleAttribute("data-posters", inHero); // they have inks of their own: nothing in sight wears the page's
    root.style.backgroundColor = bg; // fades by itself: see `html` in index.css
    root.style.setProperty("--bg", bg);
    root.style.setProperty("--ink", ink);
    root.style.setProperty("--accent", pop);
    let now = true; // the bar of a phone's browser: the opening has a colour of its own
    void opening.left.then(() => { if (now) document.querySelector("meta[name=theme-color]")?.setAttribute("content", bg); });
    return () => { now = false; };
  }, [light, slow, bg, ink, pop, inHero, home.ground]);
  useEffect(() => { if (hl) document.documentElement.dataset.hl = hl; else delete document.documentElement.dataset.hl; }, [hl]);
  useEffect(() => {
    const author = SITE.author[lang], bn = lang === "bn";
    document.title =
      route.name === "book" ? `${book.title[lang]}, ${author}`
      : route.name === "cart" ? `${bn ? "কার্ট" : "Cart"}, ${author}`
      : route.name === "checkout" ? `${bn ? "চেকআউট" : "Checkout"}, ${author}`
      : route.name === "account" ? `${bn ? "আপনার অ্যাকাউন্ট" : "Your account"}, ${author}`
      : route.name === "tonight" ? `${bn ? "আজ রাতের গল্প" : "Tonight's story"}, ${author}`
      : `${author}, ${bn ? "বই" : "books"}`;
  }, [route.name, book, lang]);

  // ── shelf ──
  const select = useCallback((by: number) => {
    const { order } = live.current, n = order.length;
    setSelected((s) => order[(((order.indexOf(s) + by) % n) + n) % n]);
    sound.shelf(by);
  }, []);
  const onArrange = (k: Arrange) => {
    if (k === arrange) return;
    setArrange(k);
    S.arranged++;
    if (flat) sound.sheet(true); else sound.sort();
  };

  // ── turning pages ──
  const turn = useCallback((dir: 1 | -1) => {
    const r = live.current.route;
    if (r.name !== "book" || !r.page) return;
    const spread = (r.page - 1) >> 1;
    const next = onePage() ? r.page + dir : (spread + dir) * 2 + 1;
    if (next < 1 || next > SPREADS * 2) return;
    if (!live.current.solid && (next - 1) >> 1 !== spread) sound.page(dir); // the 3D book says it itself, as the leaf goes
    setBookmarks((m) => ({ ...m, [r.slug]: next }));
    replace({ ...r, page: next });
  }, [setBookmarks]);

  // ── pointer: hover, click, swipe, highlighter ──
  useEffect(() => {
    const blocked = (e: Event) => !!(e.target as Element).closest?.("button, a, input, summary, dialog, [data-block], [data-slot], header, .tab, .sheet");
    // one press: what it landed on, what it turned into, and how fast it is going
    let start: { x: number; y: number; hit: string | null; doing: null | "spin" | "row"; lx: number; ly: number; t: number; v: number; acc: number; steps: number } | null = null;
    let inked = 0; // when the highlighter last moved
    const stepPx = (e: PointerEvent) => (e.pointerType === "touch" ? Math.min(180, Math.max(110, S.size.w * 0.34)) : 92); // drag this far and the next book turns out
    const track = (e: PointerEvent) => {
      const p = S.pointer;
      p.on = e.pointerType !== "touch";
      p.x = e.clientX;
      p.y = e.clientY;
      p.nx = (e.clientX / S.size.w) * 2 - 1;
      p.ny = 1 - ((e.clientY - (TOUCH ? DECK.stage?.getBoundingClientRect().top ?? 0 : 0)) / S.size.h) * 2;
      p.free = e.pointerType !== "touch" && !blocked(e);
    };
    const move = (e: PointerEvent) => {
      track(e);
      if (start && !S.drawing) drag(e, start);
      const d = S.drawing;
      if (!d) return;
      const p = S.pagePoint?.(S.pointer.nx, S.pointer.ny), last = d.points[d.points.length - 1];
      if (p && p.side === d.side && Math.hypot(p.x - last.x, p.y - last.y) > 0.006) {
        const now = e.timeStamp;
        sound.mark(Math.hypot(p.x - last.x, p.y - last.y) / Math.max(0.008, (now - inked) / 1000) / 1.6);
        inked = now;
        d.points.push({ x: p.x, y: p.y });
        S.strokesTick++;
      }
    };
    /** Dragging a book turns it in the hand; dragging the shelf pulls the row along. */
    const drag = (e: PointerEvent, s: NonNullable<typeof start>) => {
      const { mode, home, selected } = live.current;
      if (!s.doing) {
        const dx = Math.abs(e.clientX - s.x), dy = Math.abs(e.clientY - s.y), touch = e.pointerType === "touch";
        if (Math.hypot(dx, dy) < 6 || (touch && dy > dx)) return;
        const shelf = mode === "home" && home.zone === "shelf";
        if (shelf && !S.flatShelf && (touch || s.hit !== selected)) { s.doing = "row"; row.held = true; }
        else if (s.hit && (mode === "home" || mode === "detail" || mode === "cart")) { s.doing = "spin"; pickUp(mode === "cart" ? STACK : s.hit); sound.lift(); }
        else return;
      }
      const dx = e.clientX - s.lx, dy = e.clientY - s.ly, dt = Math.max(1, e.timeStamp - s.t);
      s.lx = e.clientX; s.ly = e.clientY; s.t = e.timeStamp;
      if (s.doing === "spin") { dragBy(dx, dy); return; }
      s.v += (dx / dt - s.v) * 0.5;
      s.acc += dx;
      const step = stepPx(e), n = Math.trunc(s.acc / step);
      if (n) { s.acc -= n * step; s.steps += Math.abs(n); select(-n); }
      row.to = (s.acc * VIEW_H) / S.size.h;
    };
    const down = (e: PointerEvent) => {
      track(e);
      if (e.button !== 0 || !e.isPrimary || blocked(e)) return;
      const hit = S.pick?.(S.pointer.nx, S.pointer.ny)?.slug ?? null;
      start = { x: e.clientX, y: e.clientY, hit, doing: null, lx: e.clientX, ly: e.clientY, t: e.timeStamp, v: 0, acc: 0, steps: 0 };
      const { mode, hl } = live.current;
      if (mode === "open" && hl) {
        const p = S.pagePoint?.(S.pointer.nx, S.pointer.ny);
        if (p) inked = e.timeStamp;
        if (p) S.drawing = { color: hl, side: p.side, spread: (S.page - 1) >> 1, points: [{ x: p.x, y: p.y }] };
      }
    };
    const up = (e: PointerEvent) => {
      const s = start, d = S.drawing;
      start = null;
      if (d) {
        S.drawing = null;
        sound.unmark();
        S.strokesTick++;
        if (d.points.length > 1) { const slug = S.slug; setStrokes((m) => ({ ...m, [slug]: [...(m[slug] ?? []), d] })); }
        return;
      }
      letGo();
      if (!s) return;
      track(e);
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      const { mode, home, selected, hl } = live.current;
      const onShelf = mode === "home" && home.zone === "shelf" && !S.flatShelf;
      if (s.doing === "row") {
        // a flick carries on for up to four books; a short, clear pull always moves one. Under a finger one swipe is one book, and only a long pull is more
        const still = e.timeStamp - s.t > 90, most = e.pointerType === "touch" ? (s.steps ? 0 : 1) : 4;
        const n = still ? 0 : Math.max(-most, Math.min(most, Math.round((s.v * 190) / stepPx(e))));
        const go = n || (!s.steps && Math.abs(dx) > 36 ? Math.sign(dx) : 0);
        if (go) select(-go);
      } else if (s.doing) return;
      else if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (mode === "open" && !hl) turn(dx < 0 ? 1 : -1);
      } else if (Math.hypot(dx, dy) < 8) {
        const hit = S.pick?.(S.pointer.nx, S.pointer.ny);
        if (!hit) return;
        if (mode === "open") { if (!hl) turn((onePage() ? S.pointer.nx > 0 : hit.side > 0) ? 1 : -1); }
        else if (mode === "detail") openBook(hit.slug);
        else if (mode === "home") {
          if (onShelf && hit.slug !== selected) { setSelected(hit.slug); sound.shelf(S.pointer.nx > 0 ? 1 : -1); }
          else viewBook(hit.slug);
        }
      }
    };
    const cancel = () => { sound.unmark(); letGo(); start = null; S.drawing = null; S.pointer.free = S.pointer.on = false; };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    document.documentElement.addEventListener("pointerleave", cancel);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      document.documentElement.removeEventListener("pointerleave", cancel);
    };
  }, [openBook, viewBook, select, turn, setStrokes]);

  // ── keyboard ──
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return; // a menu or dialog has already used this key
      if (document.querySelector('dialog[open], [role="dialog"][data-state="open"]') || (e.target as Element).closest?.("input, textarea, select") || e.ctrlKey || e.metaKey || e.altKey) return;
      const { mode, home } = live.current;
      if (e.key === "/") { e.preventDefault(); setSearching(true); return; }
      if (e.key === "Escape") {
        if (mode !== "home") back();
        return;
      }
      const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!dir) return;
      if (mode === "open") turn(dir);
      else if (mode === "home" && home.zone === "shelf") select(dir);
      else if (mode === "home" && home.zone === "hero") {
        const i = home.hero + dir;
        if (i >= 0) scrollTo(i > LAST ? shelfRestY() : heroRestY(i), true);
      } else if (mode === "detail") {
        beside(dir);
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [beside, back, turn, select]);

  // ── cart ──
  const put = useCallback((slug: string, format: Format, inscription?: string) => {
    setCart((c) => {
      // "one more" goes to the line already there, whatever its dedication
      const key = inscription ? `${slug}|${format}|${inscription}` : c.find((i) => i.slug === slug && i.format === format)?.key ?? `${slug}|${format}|`;
      return c.some((i) => i.key === key)
        ? c.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i))
        : [...c, { key, slug, format, qty: 1, inscription }];
    });
  }, [setCart]);
  const add = (slug: string, format: Format, inscription?: string) => { sound.laid(heft(bookBySlug(slug))); put(slug, format, inscription); };
  /** The three books of the set, whichever of them are not in the cart yet. */
  const addSet = () => {
    const missing = SET.slugs.filter((slug) => !cart.some((i) => i.slug === slug));
    sound.boxed(missing.map((slug) => heft(bookBySlug(slug))));
    missing.forEach((slug) => put(slug, "print"));
  };
  const inCart = (slug: string, f: Format) => cart.reduce((a, i) => a + (i.slug === slug && i.format === f ? i.qty : 0), 0);
  const changeQty = (key: string, d: number) => {
    const line = cart.find((i) => i.key === key);
    if (line) { if (d > 0) sound.laid(heft(bookBySlug(line.slug))); else sound.taken(); }
    setCart((c) => c.map((i) => (i.key === key ? { ...i, qty: i.qty + d } : i)).filter((i) => i.qty > 0));
  };
  const removeOne = (slug: string, f: Format) => {
    const line = [...cart].reverse().find((i) => i.slug === slug && i.format === f);
    if (line) changeQty(line.key, -1);
  };

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(window.location.href); return true; } catch { return false; }
  };
  const spread = (page - 1) >> 1;
  const bn = lang === "bn";
  const under = mode === "home" ? home.released : mode === "detail" ? bookPage.released : mode !== "open" && passed.off; // the page runs underneath the header

  return (
    <>
      <Pinned mode={mode} turning={turning}>
        <Deck mode={mode} night={night} flat={!solid} past={mode === "home" && home.zone !== "hero"} pile={S.cart.join()} near={near} onView={viewBook} />
      </Pinned>

      <Header
        ink="var(--on, var(--ink))"
        above={under || mode === "cart" || mode === "page"}
        veil={under}
        away={under && passed.down}
        here={mode !== "home" ? null : home.ground ? placeOf(home.ground) : home.zone === "shelf" ? "shelf" : null}
        cartCount={cart.reduce((a, i) => a + i.qty, 0)}
        onLang={(l) => { sound.sheet(true); setLang(l); }}
        light={light}
        onLight={choose}
        onHome={() => goSection("top")}
        onCart={() => go("#/cart")}
        onAccount={() => go("#/account")}
        onBook={viewBook}
        onSection={goSection}
        back={mode === "home" ? null : ordered ? { to: bn ? "বইয়ের কাছে ফিরুন" : "Back to the books", go: goHome } : { to: whence(lang), go: back }}
        onSearch={() => setSearching(true)}
        soundOn={soundOn}
        setSoundOn={setSoundOn}
      />
      {mode === "home" && (
        <div ref={(el) => { DECK.foot = el; }} className="foot bar" style={{ visibility: "hidden" }} data-block role="region" aria-label={bn ? "এখন" : "Right now"}>
          <OnAir />
          <button className="act" onClick={() => goSection("shelf")}>{bn ? `সব ${digits(BOOKS.length, lang)}টা বই` : `All ${BOOKS.length} books`}</button>
        </div>
      )}
      {(mode === "home" || mode === "detail") && (
        <div ref={(el) => { DECK.steps = el; }} className="steps" data-on={mode} style={{ visibility: "hidden", opacity: 0 }}>
          <button className="step" onClick={() => step(-1)} aria-label={bn ? "আগের বই" : "The book before"}><Arrow dir="left" /></button>
          <button className="step" onClick={() => step(1)} aria-label={bn ? "পরের বই" : "The next book"}><Arrow dir="right" /></button>
        </div>
      )}

      {/* the books: in front of the paintings, behind the text and controls */}
      <Pinned mode={mode} turning={turning}>
        {solid && (
          <div ref={(el) => { DECK.stage = el; }} className="books" aria-hidden>
            <Guard onFail={noStage}><Suspense><Stage onReady={stageUp} onFail={noStage} /></Suspense></Guard>
          </div>
        )}
        <div ref={(el) => { DECK.edges = el; }} className="shelf-edges" style={{ visibility: "hidden" }} aria-hidden />
      </Pinned>
      <div className="dark" data-on={night || undefined} aria-hidden>
        <div ref={(el) => { DECK.lamp = el; }} className="lamp" />
        <div ref={(el) => { DECK.glow = el; }} className="lamp lamp-near" />
      </div>

      {mode === "home" && (
        <Home
          selected={selected}
          order={order}
          arrange={arrange}
          onArrange={onArrange}
          flat={flat}
          canUnflat={solid}
          onFlat={(v) => { if (v) sound.sheet(true); else sound.sort(); setFlat(v); }}
          onOpenBook={openBook}
          onViewBook={viewBook}
          onShow={showOnShelf}
          light={light}
          onLight={choose}
          onGo={(y) => scrollTo(y, true)}
          onSection={goSection}
          dedication={dedications["kuashar-phool"] ?? NO_DEDICATION}
          onDedication={(d) => dedicate("kuashar-phool", d)}
          signed={(slug) => inCart(slug, "signed")}
          onSign={(slug) => add(slug, "signed", written(dedications[slug] ?? NO_DEDICATION) || undefined)}
          onUnsign={(slug) => removeOne(slug, "signed")}
          setDone={setDone}
          onAddSet={addSet}
          onCart={() => go("#/cart")}
        />
      )}
      {mode === "detail" && (
        <Detail
          key={visit}
          book={book}
          turning={turning}
          side={bookPage.side}
          gone={bookPage.gone}
          onGo={(y) => scrollTo(y, true)}
          onBook={viewBook}
          onBack={goHome}
          onShelf={() => showOnShelf(current)}
          onAdd={add}
          onRemoveOne={removeOne}
          inCart={inCart}
          onOpenBook={openBook}
          dedication={dedications[current] ?? NO_DEDICATION}
          onDedication={(d) => dedicate(current, d)}
        />
      )}
      {mode === "open" && (
        <>
          <main className="sr-only">
            <h1>{book.title[lang]}</h1>
            <p>{bn ? "নমুনা পাতা এখনও আসেনি। প্রথম কয়েক পাতা এখানে থাকবে।" : "The sample has not been supplied yet. The first pages will be here."}</p>
            {words && <p>{words}</p>}
          </main>
          {(!solid || low) && <FlatPages book={book} page={page} />}
          <OpenControls
            page={page}
            canMark={solid && !low}
            onTurn={turn}
            onClose={back}
            hl={hl}
            setHl={(v) => { sound.cap(v !== null); setHl(v); }}
            soundOn={soundOn}
            setSoundOn={setSoundOn}
            marked={(strokes[current] ?? []).some((s) => s.spread === spread)}
            onClear={() => { sound.sheet(false); setStrokes((m) => ({ ...m, [current]: (m[current] ?? []).filter((s) => s.spread !== spread) })); }}
            onCopyLink={copyLink}
            onAdd={canSell(book) ? () => { put(current, "print"); go("#/cart"); } /* there it is heard as it lands on the others */ : undefined}
          />
        </>
      )}
      {mode === "cart" && (
        <Cart
          items={cart}
          onQty={changeQty}
          onRemove={(key) => { sound.taken(); setCart((c) => c.filter((i) => i.key !== key)); }}
          onBook={viewBook}
          onBack={goHome}
          onCheckout={() => go("#/checkout")}
        />
      )}
      {route.name === "checkout" && (
        <Checkout
          items={cart}
          ordered={ordered}
          onOrder={(o) => { setOrdered(o); setCart([]); scrollTo(0, false); }}
          onBack={goHome}
          onAccount={() => go("#/account")}
        />
      )}
      {route.name === "account" && <Account bookmarks={bookmarks} onOpenBook={openBook} onBooks={() => goSection("shelf")} onIn={() => scrollTo(0, false)} />}
      {route.name === "tonight" && <Tonight onBack={goHome} />}
      {route.name === "lost" && <NotFound onBack={goHome} />}

      <Try />
      {searching && <Search onClose={() => setSearching(false)} onPick={(slug) => { setSearching(false); viewBook(slug); }} />}
    </>
  );
}
