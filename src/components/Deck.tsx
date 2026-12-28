import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BOOKS, FEATURED, bookBySlug, canSell, type Book } from "../site.config";
import { SCENES } from "../scenes";
import { DECK, type Parts } from "../motion";
import { outlineAt, pileTop } from "../poses";
import { isPale, lit, wear } from "../ink";
import { useLang } from "../i18n";
import { headPx, TOUCH, type Mode } from "../stageState";
import { clearanceOf, onFonts, outlineOf, titleFace, widthOf } from "./Lettering";
import { Buy } from "./Paper";

/** One poster to a book: its painting, and its title behind the book. One element for the whole
    site, so that a book opened from the home page stays exactly where it is; `tick()` moves every panel. */
export default function Deck({ mode, night, flat, past, pile, near, onView }: {
  mode: Mode;
  night: boolean;
  flat: boolean; // no WebGL: show printed covers instead of 3D books
  past: boolean; // the last poster is giving way to the shelf
  pile: string; // the books that lie in the cart, from the lowest up
  near: string; // the books that may be opened next
  onView: (slug: string) => void;
}) {
  const { L } = useLang();
  // a painting is fetched and decoded before it is hung, and only when its book is near
  const [hung, setHung] = useState<ReadonlySet<string>>(() => new Set());
  useEffect(() => {
    let gone = false;
    const want = [...new Set([...near.split(","), ...(mode === "home" ? FEATURED : [])].map((slug) => SCENES[slug].src))];
    void (async () => {
      for (const src of want) {
        const img = new Image();
        img.src = src;
        await img.decode().catch(() => {});
        if (gone) return;
        setHung((v) => (v.has(src) ? v : new Set(v).add(src)));
      }
    })();
    return () => { gone = true; };
  }, [near, mode]);
  return (
    <div ref={(el) => { DECK.win = el; }} className="deck fade" data-mode={mode} role="region" aria-label={L("The books", "বইগুলো")}>
      {BOOKS.map((b) => {
        const scene = SCENES[b.slug], follow = past && b.slug === FEATURED[FEATURED.length - 1]; // it turns with the wall of the shelf
        return (
          <div
            key={b.slug}
            ref={(el) => { if (el) DECK.panels.set(b.slug, el); else DECK.panels.delete(b.slug); }}
            className="scene"
            data-pale={(!night && isPale(b)) || undefined}
            data-follow={follow || undefined}
            style={{ ...(follow ? null : wear(lit(b, night))), visibility: "hidden" }}
          >
            <div className="art" data-hung={hung.has(scene.src) || undefined} style={{ backgroundImage: hung.has(scene.src) ? `url(${scene.src})` : undefined, backgroundPosition: scene.focus }} />
            <Poster book={b} caption={mode === "home" && FEATURED.includes(b.slug)} soon={near.includes(b.slug) || (mode === "home" && FEATURED.includes(b.slug))} hidden={mode === "page"} onView={onView} />
            {flat && (mode === "home" || mode === "detail") && (
              <span className="spot ![visibility:inherit] flex items-center justify-center">
                <img src={b.cover.front} alt={`${b.title.bn} (${b.title.en})`} className="flat-cover" draggable={false} />
              </span>
            )}
          </div>
        );
      })}
      <div ref={(el) => { DECK.rest = el; }} className="spot" />
      <div ref={(el) => { DECK.spot = el; }} className="spot spot-now" />
      {/* after the two above: it measures itself by them as soon as it is there */}
      <AnimatePresence>{mode === "cart" && <CartWord pile={flat ? "" : pile} />}</AnimatePresence>
    </div>
  );
}

/** The cart's own word. It stands behind the pile, which hides no more than the feet of its letters: the higher the pile, the smaller the word. */
function CartWord({ pile }: { pile: string }) {
  const { lang, L } = useLang(), text = L("Cart", "কার্ট");
  const word = useRef<HTMLParagraphElement>(null);
  const [at, setAt] = useState<{ fontSize: number; top: number }>();
  useLayoutEffect(() => {
    if (!pile) return setAt(undefined); // it has the place to itself, as the stylesheet sets it
    const measure = () => {
      const w = DECK.rest!.offsetWidth, h = word.current!.parentElement!.offsetHeight, head = headPx(), feet = 0.19, { up } = outlineOf(text);
      const top = pileTop({ width: w, height: h }, { top: head, height: h * 0.58 - head });
      const fontSize = Math.min(w * 0.46, h * 0.46, (top - head - 10) / (up - feet));
      setAt({ fontSize, top: top + (feet - FOOT) * fontSize });
    };
    measure();
    window.addEventListener("resize", measure);
    const off = onFonts(measure);
    return () => { window.removeEventListener("resize", measure); off(); };
  }, [pile, text]);
  // it comes once the other books have cleared the wall
  return (
    <motion.p
      ref={word} className="lettering deck-word" lang={lang} data-alone={!pile || undefined} style={at} aria-hidden
      initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.4, duration: 0.55 } }} exit={{ opacity: 0, transition: { duration: 0.22 } }}
    >
      {text}
    </motion.p>
  );
}

type Setting = { size: number; lines: string[]; from: [number, number][]; to: [number, number][]; drop: number };
const LINE = 1.02; // from one line of a title to the next, or more where signs would touch
const FOOT = 0.315; // from the middle of a line down to the foot of its letters
const TUCK = 0.13; // how much of a title may stand behind the book: the feet of its letters
const SIGN = 0.04; // and of a sign: without its foot, a flower (ফুল) would read as a fruit (ফল)
const DEEP = 0.2; // under a short window the title may go this much further in, so that every book stands in the same place on its poster
const DROP = 0.09; // only where that is not enough may a book stand lower than the others, by this share of its place
const MOST = { h: 0.236, w: 0.31 }; // the size of every title, as a share of the window: whichever is smaller
const ALIKE = (w: number) => (w < 768 ? 1.25 : 1); // on a phone a long title may be this much smaller than the rest; elsewhere they are all one size

const placeOf = () => ({ top: DECK.rest!.offsetTop, height: DECK.rest!.offsetHeight, w: DECK.rest!.offsetWidth, h: DECK.win!.offsetHeight }); // not `innerWidth`: a phone may report another while the page loads
type Place = ReturnType<typeof placeOf>;

/**
 * The largest a title can stand on its poster, up to `most` px: whole, in the middle, with an
 * even space between its words. The book stands in front of its last line. It breaks into lines
 * only where that makes it larger.
 */
function fit(book: Book, { top, height, w, h }: Place, most: number) {
  const side = Math.max(w < 768 ? 18 : 40, w * 0.028);
  const edge = outlineAt(book, { width: w, height: h }, { top, height });
  // it keeps under the header, but a tall stroke may rise in the empty space to either side of the site's name
  const ceiling = (x: number) => (w >= 1024 && Math.abs(x) > 104 && Math.abs(x) < w / 2 - 400 ? headPx() * 0.7 : headPx() + 4);
  const words = book.title.bn.split(" ");
  let best = { size: 0, line: LINE, foot: 0, drop: 0, lines: [book.title.bn] };
  for (let cuts = 0; cuts < 1 << (words.length - 1); cuts++) {
    const lines = [words[0]];
    words.slice(1).forEach((x, i) => { if (cuts & (1 << i)) lines.push(x); else lines[lines.length - 1] += ` ${x}`; });
    const line = Math.max(LINE, ...lines.slice(1).map((l, i) => clearanceOf(lines[i], l)));
    const { heads } = outlineOf(lines[0]), { feet } = outlineOf(lines[lines.length - 1]);
    for (let size = Math.min((w - side * 2) / Math.max(...lines.map((l) => widthOf(l, "bn"))), most); size > best.size; size *= 0.985) {
      const foot = Math.min(top + height * 0.2, ...feet.map(({ x, low }) => edge.top(x * size) - (low > SIGN ? low - SIGN : -TUCK) * size));
      const need = Math.max(...heads.map(({ x, high }) => ceiling(x * size) - foot + ((lines.length - 1) * line + high) * size));
      if (need > height * DROP) continue;
      const at = foot + Math.max(0, need);
      // on a phone or a tablet the windows are so short that the signs themselves would go in: there the book stands lower instead
      const signs = TOUCH ? Math.min(...feet.map(({ x, low }) => (low > SIGN ? edge.top(x * size) - (low - SIGN) * size : Infinity))) : Infinity;
      const drop = Math.max(0, need - DEEP * size, at - signs);
      if (TOUCH && w >= 560 && drop > height * 0.055) continue; // a tablet, or a phone on its side, has less room under the book
      best = { size, line, foot: at, drop, lines };
    }
  }
  return best;
}

/** The featured titles are read one after another, so they are all of one size, and no other title is larger. */
let known = { key: "", size: 0 };
function standard(at: Place) {
  const most = Math.min(at.h * MOST.h, at.w * MOST.w), key = Object.values(at).join() + FEATURED.map((s) => widthOf(bookBySlug(s).title.bn, "bn")).join();
  if (known.key !== key) known = { key, size: Math.min(most, ALIKE(at.w) * Math.min(...FEATURED.map((s) => fit(bookBySlug(s), at, most).size))) };
  return known.size;
}

/** How a title stands on its poster. Asked for again whenever the window changes, as it does on a phone each time the address bar comes or goes; worked out only if that changes anything here. */
const arranged = new Map<string, { key: string; as: Setting }>();
function arrange(book: Book): Setting {
  const at = placeOf(), most = standard(at), key = [Object.values(at), most, headPx(), widthOf(book.title.bn, "bn")].join();
  if (arranged.get(book.slug)?.key !== key) arranged.set(book.slug, { key, as: setTitle(book, at, most) });
  return arranged.get(book.slug)!.as;
}
function setTitle(book: Book, at: Place, most: number): Setting {
  const { size, line, foot, lines, drop } = fit(book, at, most), last = foot - FOOT * size - at.top - at.height / 2;
  // centred by what is seen of it, not by its box
  const to = lines.map((l, i): [number, number] => [-outlineOf(l).middle * size, last - (lines.length - 1 - i) * line * size]);
  return { size, lines, from: to.map(([x, y]) => [x, y + size * 0.4]), to, drop };
}

// Safari has no word for an idle moment
const whenIdle: (f: () => void) => number = window.requestIdleCallback ? (f) => window.requestIdleCallback(f) : (f) => window.setTimeout(f, 400);
const notNow = (id: number) => (window.cancelIdleCallback ?? clearTimeout)(id);

/** What a poster says: the title behind the book and, on the home page, its caption and the way in. */
function Poster({ book, caption, soon, hidden, onView }: {
  book: Book;
  caption: boolean;
  soon: boolean; // it is in sight, or may be next
  hidden: boolean; // there is nothing to measure while the deck is away
  onView: (slug: string) => void;
}) {
  const { lang, L, pick } = useLang();
  const root = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<Setting>({ size: 0, lines: [book.title.bn], from: [[0, 0]], to: [[0, 0]], drop: 0 });
  useLayoutEffect(() => {
    const measure = () => DECK.rest?.offsetHeight && setNow((v) => {
      const next = arrange(book);
      return JSON.stringify(v) === JSON.stringify(next) ? v : next;
    });
    let idle = 0;
    const ask = soon ? measure : () => { notNow(idle); idle = whenIdle(measure); }; // it takes a moment, so what is out of sight waits for a quiet one
    ask();
    window.addEventListener("resize", ask);
    const off = onFonts(ask);
    void document.fonts?.load(titleFace(40), book.title.bn).then(ask, () => {});
    return () => { window.removeEventListener("resize", ask); off(); notNow(idle); };
  }, [book, soon, hidden, lang, caption]); // on a phone the words under a book, and so the room for it, are not always as high
  useLayoutEffect(() => {
    const el = root.current!, all = (s: string) => [...el.querySelectorAll<HTMLElement>(s)];
    const parts: Parts = {
      title: all(".poster-title > span"), from: now.from, to: now.to, lines: all(".poster-words > *"),
      img: el.parentElement!.firstElementChild as HTMLElement,
    };
    DECK.titles.set(book.slug, parts);
    DECK.drop.set(book.slug, now.drop);
    return () => { DECK.titles.delete(book.slug); if (parts.img) parts.img.style.transform = ""; };
  }, [book.slug, now, lang, caption]);
  return (
    <div ref={root} className="poster">
      <p lang="bn" className="poster-title lettering" style={{ fontSize: now.size || undefined }}>
        {now.lines.map((l) => <span key={l}>{l} </span>)}
      </p>
      {caption && (
        <div className="poster-words">
          {lang === "en" && <p className="title-3">{book.title.en}</p>}
          <p className="hook">{pick(book.hook)}</p>
          <Buy price={canSell(book) ? book.listPrice : undefined} label={L("See the book", "বইটা দেখুন")} onClick={() => onView(book.slug)} />
        </div>
      )}
    </div>
  );
}
