import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BOOKS, FEATURED, canSell, type Book } from "../site.config";
import { SCENES } from "../scenes";
import { DECK, type Parts } from "../motion";
import { outlineAt, pileTop } from "../poses";
import { isPale, lit, wear } from "../ink";
import { useLang } from "../i18n";
import { headPx, isLow, isTall, type Mode } from "../stageState";
import { clearanceOf, onFonts, outlineOf, titleFace, widthOf } from "./Lettering";
import { Buy } from "./Paper";

/** One poster to a book: its painting, and its title behind the book. One element for the whole
    site, so that a book opened from the home page stays exactly where it is; `tick()` moves every panel. */
export default function Deck({ mode, night, flat, past, pile, onView }: {
  mode: Mode;
  night: boolean;
  flat: boolean; // no WebGL: show printed covers instead of 3D books
  past: boolean; // the last poster is giving way to the shelf
  pile: string; // the books that lie in the cart, from the lowest up
  onView: (slug: string) => void;
}) {
  // decode every painting ahead of time, the featured ones first
  useEffect(() => {
    const order = [...DECK.panels.keys()].sort((a, b) => FEATURED.indexOf(b) - FEATURED.indexOf(a));
    void (async () => { for (const slug of order) { const img = new Image(); img.src = SCENES[slug].src; await img.decode().catch(() => {}); } })();
  }, []);
  return (
    <div ref={(el) => { DECK.win = el; }} className="deck fade" data-mode={mode}>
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
            <div className="art" style={{ backgroundImage: `url(${scene.src})`, backgroundPosition: scene.focus }} />
            <Poster book={b} caption={mode === "home" && FEATURED.includes(b.slug)} hidden={mode === "page"} onView={onView} />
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

type Setting = { size: number; words: string[]; whole: boolean; from: [number, number][]; to: [number, number][] };
const SPACE = 0.11; // between two words, at 1px
const LINE = 1.02; // from one line of a title to the next, or more where signs would touch
const FOOT = 0.315; // from the middle of a line down to the foot of its letters
/** How far a word reaches in behind the book: a part of a letter, and hardly at all where only a
    sign stands there, since it would read as another word without it. */
const TUCK = 0.17, SIGN = 0.05;
const endsInSign = /[\u0982\u0983\u09BE\u09C0\u09CB\u09CC]$/, startsWithSign = /^.[\u09BF\u09C7\u09C8\u09CB\u09CC]/;

/**
 * How a title stands around its book, as large as it will go. In a wide window its words part
 * to the left and right of the book and reach in behind it. One word, made of two, opens between
 * them: its joined line runs in behind the book on one side and comes out on the other.
 * In a tall window it is set in lines above, and the book stands in front of the last one: over
 * the feet of its letters, but not over the signs under them, or it would read as another word.
 */
function arrange(book: Book): Setting {
  const title = book.title.bn, spot = { top: DECK.rest!.offsetTop, height: DECK.rest!.offsetHeight }, w = DECK.rest!.offsetWidth; // not `innerWidth`: a phone may report another while the page loads
  // the title keeps a wide margin of its own: on a large window it stops well short of the edges
  const side = Math.max(w < 768 ? 20 : 40, w * 0.075), words = title.split(" "), wide = (t: string) => widthOf(t, "bn");
  const edge = outlineAt(book, { width: w, height: DECK.win!.offsetHeight }, spot), centre = spot.top + spot.height / 2;
  if (!isTall()) {
    const low = isLow(), mid = -spot.height * (low ? 0.2 : 0.03), whole = Boolean(book.halves), lift = whole ? 0 : low ? 0.1 : 0.16;
    const most = spot.height * (low ? 0.44 : whole ? 0.58 : 0.48); // where it is low, clear of the words in the corners below
    const splits = book.halves ? [book.halves] : words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
    /** How far from the middle a side of the title begins, set at `size`. */
    const inner = (text: string, way: 1 | -1, size: number) => {
      const y = centre + mid + way * lift * size, reach = way < 0 ? edge.left : edge.right;
      const tuck = (way < 0 ? endsInSign : startsWithSign).test(text) ? SIGN : TUCK;
      return Math.max(...[-0.36, 0, FOOT].map((k) => reach(y + k * size)).filter(Number.isFinite), 0) - tuck * size;
    };
    let best = { size: 0, l: title, r: "" };
    for (const [l, r] of splits) {
      const fits = (size: number) => ([[l, -1], [r, 1]] as const).every(([t, way]) => inner(t, way, size) + wide(t) * size <= w / 2 - side);
      for (let size = most; size > best.size; size *= 0.985) if (fits(size)) best = { size, l, r };
    }
    const { size, l, r } = best, wl = wide(l) * size, wr = wide(r) * size, all = wl + wr + (whole ? 0 : SPACE * size);
    const nl = inner(l, -1, size), nr = inner(r, 1, size);
    // the shorter side stands a little away from the book, as far as it has room, so that the two balance
    const slack = (near: number, own: number, other: number) => (whole ? 0 : Math.max(0, Math.min((other - own) / 4, w / 2 - side - near - own)));
    return {
      size, whole,
      words: [l, r],
      from: [[-(all - wl) / 2, mid], [(all - wr) / 2, mid]],
      to: [[-(nl + wl / 2 + slack(nl, wl, wr)), mid - size * lift], [nr + wr / 2 + slack(nr, wr, wl), mid + size * lift]],
    };
  }
  // in lines, whichever way of breaking them can be set largest
  const ceiling = headPx() + 4;
  let best = { size: 0, line: LINE, foot: 0, lines: [title] };
  for (let cuts = 0; cuts < 1 << (words.length - 1); cuts++) {
    const lines = [words[0]];
    words.slice(1).forEach((x, i) => { if (cuts & (1 << i)) lines.push(x); else lines[lines.length - 1] += ` ${x}`; });
    const line = Math.max(LINE, ...lines.slice(1).map((l, i) => clearanceOf(lines[i], l)));
    const { up } = outlineOf(lines[0]), { feet } = outlineOf(lines[lines.length - 1]);
    for (let size = Math.min((w - side * 2) / Math.max(...lines.map(wide)), w * 0.4); size > best.size; size *= 0.98) {
      const foot = Math.min(spot.top + spot.height * 0.2, ...feet.map(({ x, low }) => edge.top(x * size) - (low > 0.03 ? low * 0.72 : low - 0.15) * size));
      if (foot - ((lines.length - 1) * line + up) * size >= ceiling) best = { size, line, foot, lines };
    }
  }
  const { size, line, foot, lines } = best, last = foot - FOOT * size - centre;
  const to = lines.map((_, i): [number, number] => [0, last - (lines.length - 1 - i) * line * size]);
  return { size, whole: false, words: lines, from: to.map(([, y], i) => [(i % 2 ? 1 : -1) * 46, y + size * 0.4]), to };
}

/** What a poster says: the title behind the book and, on the home page, its caption and the way in. */
function Poster({ book, caption, hidden, onView }: {
  book: Book;
  caption: boolean;
  hidden: boolean; // there is nothing to measure while the deck is away
  onView: (slug: string) => void;
}) {
  const { lang, L, pick } = useLang();
  const root = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<Setting>({ size: 0, words: [book.title.bn], whole: false, from: [[0, 0]], to: [[0, 0]] });
  useLayoutEffect(() => {
    const measure = () => DECK.rest?.offsetHeight && setNow((v) => {
      const next = arrange(book);
      return JSON.stringify(v) === JSON.stringify(next) ? v : next;
    });
    measure();
    window.addEventListener("resize", measure);
    const off = onFonts(measure);
    void document.fonts?.load(titleFace(40), book.title.bn).then(measure, () => {});
    return () => { window.removeEventListener("resize", measure); off(); };
  }, [book, hidden]);
  useLayoutEffect(() => {
    const el = root.current!, all = (s: string) => [...el.querySelectorAll<HTMLElement>(s)];
    const parts: Parts = {
      words: all(".poster-title > span"), whole: now.whole, from: now.from, to: now.to, lines: all(".poster-words > *"),
      img: el.parentElement!.firstElementChild as HTMLElement,
    };
    DECK.titles.set(book.slug, parts);
    return () => { DECK.titles.delete(book.slug); if (parts.img) parts.img.style.transform = ""; };
  }, [book.slug, now, lang, caption]);
  return (
    <div ref={root} className="poster">
      <p lang="bn" className="poster-title lettering" style={{ fontSize: now.size || undefined }}>
        {now.words.map((w) => <span key={w}>{w}{!now.whole && " "}</span>)}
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
