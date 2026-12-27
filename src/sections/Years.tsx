import { useEffect, useLayoutEffect, useReducer, useRef, useState, type CSSProperties, type RefObject } from "react";
import { useReducedMotion } from "motion/react";
import { BOOKS, type Book } from "../site.config";
import { digits, useLang } from "../i18n";
import { clamp01, lerp } from "../stageState";
import { onFonts, widthOf } from "../components/Lettering";
import { Cover, lightAt } from "../components/Paper";
import { put, smoother, turned } from "../motion";
import { PINNED_SCENE, useLean, useScrub, useStill } from "../components/Reveal";
import { useVersion } from "../try";

const FIRST = Math.min(...BOOKS.map((b) => b.year)), LATEST = Math.max(...BOOKS.map((b) => b.year));
const YEARS: { year: number; books: Book[] }[] = Array.from({ length: LATEST - FIRST + 1 }, (_, i) => ({ year: FIRST + i, books: BOOKS.filter((b) => b.year === FIRST + i) })).filter(({ books }) => books.length);
const LAST_YEAR = YEARS.length - 1;
/** Each place of the number is a wheel with only the figures it needs. `turnsAt`: the years at which it moves on to the next. */
const WHEELS = [0, 1, 2, 3].map((place) => {
  const all = YEARS.map(({ year }) => String(year)[place]), figures = [all[0]], turnsAt: number[] = [];
  all.forEach((f, i) => { if (i && f !== all[i - 1]) { figures.push(f); turnsAt.push(i - 1); } });
  return { figures, turnsAt };
});

/** The books in the order they came out, each with the place of its year and its own place in that year. */
const ROW = YEARS.flatMap(({ year, books }, k) => books.map((book, j) => ({ book, year, k, j })));

type Dial = { els: (HTMLSpanElement | null)[]; x: number };
type Ways = { onBook: (slug: string) => void; onGo: (y: number) => void };

/** The number clicks over by itself, halfway: wherever the page stops, it shows a whole year. */
const turn = (dial: Dial, x: number) => {
  dial.x = x;
  WHEELS.forEach(({ turnsAt }, i) => {
    const el = dial.els[i], n = turnsAt.filter((at) => x - at >= 0.5).length;
    if (!el) return;
    put(el, "transform", `translate3d(0, ${(-1.1 * n).toFixed(1)}em, 0)`);
    put(el.parentElement, "width", (el.children[n] as HTMLElement).dataset.wide!); // each place as wide as the figure in it, so all stand evenly
  });
};
function Wheels({ at }: { at: RefObject<Dial> }) {
  const { lang } = useLang();
  const [, again] = useReducer((n: number) => n + 1, 0);
  useEffect(() => onFonts(again), []);
  useLayoutEffect(() => turn(at.current, at.current.x)); // in another language, or typeface, they have other widths
  return (
    <p className="years-number years-wheels" aria-hidden>
      {WHEELS.map(({ figures }, i) => <span key={i}><span ref={(el) => { at.current.els[i] = el; }}>{figures.map((f, j) => <span key={j} data-wide={`${widthOf(digits(f, lang), lang).toFixed(3)}em`}>{digits(f, lang)}</span>)}</span></span>)}
    </p>
  );
}
/** Which year the page has come to: it lingers on each, and moves on in between. */
const yearAt = (p: number) => {
  const t = clamp01(p) * LAST_YEAR, i = Math.min(LAST_YEAR - 1, Math.floor(t)), r = t - i;
  return i + 0.18 * r + 0.82 * turned(r);
};
/** The titles of a year, under its covers; or of the one cover that is pointed at. */
function Said({ books }: { books: Book[] }) {
  const { pick } = useLang();
  return <p key={books[0].slug} className="years-said swap">{books.map((b) => pick(b.title)).join(", ")}</p>;
}

export default function Years(ways: Ways) {
  const version = useVersion("years"), still = useStill();
  if (version === 3) return <Index {...ways} />;
  if (version === 4) return <AsItWas {...ways} />;
  if (still) return <Still {...ways} />;
  return version === 2 ? <Strip {...ways} /> : <Growing {...ways} />;
}

const TITLE = { en: "His books by year", bn: "সাল ধরে ওঁর বই" };

/** One row, which starts with a single book and ends with all of them. Those of the year are laid open; the older ones close up behind. */
function Growing({ onBook, onGo }: Ways) {
  const { pick, num } = useLang();
  const wrap = useRef<HTMLElement>(null), row = useRef<HTMLOListElement>(null), wheels = useRef<Dial>({ els: [], x: 0 });
  const size = useRef({ w: 0, all: 0, tight: 0, open: [] as number[] });
  const [year, setYear] = useState(0), [over, setOver] = useState<number | null>(null);
  useScrub(wrap, PINNED_SCENE, (p) => {
    const el = row.current, { w, all, tight, open } = size.current;
    if (!el || !w) return;
    const x = yearAt(p * 1.06); // it stands still for a moment once they are all there
    turn(wheels.current, x);
    setYear(Math.round(x));
    let at = 0, end = 0;
    const spots = ROW.map(({ k, j }) => {
      const d = x - k, here = k ? smoother(-0.85 + 0.1 * j, -0.3 + 0.08 * j, d) : 1, now = 1 - smoother(0.15, 0.85, d);
      const spot = { left: at, here, now };
      end = Math.max(end, at + w * here);
      at += here * lerp(tight, open[k], now);
      return spot;
    });
    ([...el.children] as HTMLElement[]).forEach((li, i) => {
      const { left, here, now } = spots[i];
      put(li, "transform", `translate3d(${((all - end) / 2 + left + (1 - here) * w * 0.5).toFixed(1)}px, ${((1 - here) * 34).toFixed(1)}%, 0)`);
      put(li, "opacity", here.toFixed(3));
      put(li.firstElementChild as HTMLElement, "pointerEvents", here > 0.6 ? "auto" : "none");
      lightAt(li, 0.2 + 0.5 * here + 0.3 * (1 - now));
    });
  });
  useLayoutEffect(() => {
    const el = row.current!;
    const measure = () => {
      const w = (el.firstElementChild as HTMLElement).offsetWidth, all = el.offsetWidth, gap = w * 0.09, before = YEARS.map((_, k) => ROW.filter((r) => r.k < k).length);
      const room = Math.min(...YEARS.map(({ books }, k) => (before[k] ? (all - books.length * (w + gap) + gap) / before[k] : Infinity)));
      const tight = Math.max(w * 0.07, Math.min(w * 0.5, room));
      size.current = { w, all, tight, open: YEARS.map(({ books }, k) => Math.min(w + gap, books.length > 1 ? (all - w - tight * before[k]) / (books.length - 1) : Infinity)) };
    };
    measure();
    const see = new ResizeObserver(measure);
    see.observe(el);
    return () => see.disconnect();
  }, []);
  // pointed at, a book in the row is laid open: the nearest make room for it, and the two ends stay where they are
  const part = (i: number) => {
    const last = ROW.filter(({ k }) => k <= year).length - 1;
    if (over === null || over >= last || i > last) return "0px";
    const { w, tight, open } = size.current, need = Math.max(0, w * 1.09 - (ROW[over].k === year ? open[year] : tight));
    const right = last - over - 1, toLeft = !over ? 0 : right ? need / 2 : need;
    return `${(i <= over ? (over ? (-toLeft * i) / over : 0) : right ? ((need - toLeft) * (last - i)) / right : 0).toFixed(1)}px`;
  };
  const go = (k: number) => {
    const el = wrap.current!;
    onGo(el.getBoundingClientRect().top + window.scrollY + ((el.offsetHeight - window.innerHeight) * k) / LAST_YEAR / 1.06);
  };
  return (
    <section ref={wrap} id="years" data-ground="about" className="years-grow relative z-30" data-block aria-label={pick(TITLE)}>
      <div className="stage years">
        <Wheels at={wheels} />
        <ol ref={row} className="years-row" onPointerLeave={() => setOver(null)}>
          {ROW.map(({ book, year, k }, i) => (
            <li key={book.slug}>
              <button
                style={{ "--x": part(i) } as CSSProperties} data-over={over === i || undefined} aria-label={`${pick(book.title)}, ${num(year)}`}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setOver(i); }}
                onClick={() => onBook(book.slug)} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) { go(k); setOver(i); } }} onBlur={() => setOver(null)}
              >
                <Cover book={book} />
              </button>
            </li>
          ))}
        </ol>
        <Said books={over === null ? YEARS[year].books : [ROW[over].book]} />
      </div>
    </section>
  );
}

/** All his covers in one long strip, the year in the middle lit and the others waiting beside it. */
function Strip({ onBook, onGo }: Ways) {
  const { pick, num } = useLang();
  const wrap = useRef<HTMLElement>(null), track = useRef<HTMLOListElement>(null), wheels = useRef<Dial>({ els: [], x: 0 }), middles = useRef<number[]>([]);
  const [year, setYear] = useState(0);
  useScrub(wrap, PINNED_SCENE, (p) => {
    const el = track.current, m = middles.current;
    if (!el || !m.length) return;
    const x = yearAt(p), i = Math.min(LAST_YEAR - 1, Math.floor(x));
    put(el, "transform", `translate3d(${(-lerp(m[i], m[i + 1], x - i)).toFixed(1)}px, 0, 0)`);
    turn(wheels.current, x);
    setYear(Math.round(x));
    ([...el.children] as HTMLElement[]).forEach((li, i) => {
      put(li, "opacity", (1 - 0.7 * smoother(0.15, 0.85, Math.abs(i - x))).toFixed(3));
      lightAt(li, 0.5 - (i - x) * 0.5);
    });
  });
  useLean(track);
  useLayoutEffect(() => {
    const el = track.current!;
    const measure = () => { middles.current = ([...el.children] as HTMLElement[]).map((li) => li.offsetLeft + li.offsetWidth / 2); };
    measure();
    const see = new ResizeObserver(measure);
    see.observe(el);
    return () => see.disconnect();
  }, []);
  const go = (k: number) => {
    const el = wrap.current!;
    onGo(el.getBoundingClientRect().top + window.scrollY + ((el.offsetHeight - window.innerHeight) * k) / LAST_YEAR);
  };
  return (
    <section ref={wrap} id="years" data-ground="about" className="years-grow relative z-30" data-block aria-label={pick(TITLE)}>
      <div className="stage years">
        <Wheels at={wheels} />
        <ol ref={track} className="years-strip">
          {YEARS.map(({ year, books }, k) => (
            <li key={year} className="years-books">
              {books.map((b, j) => (
                <button key={b.slug} style={{ "--way": j % 2 ? -1 : 1 } as CSSProperties} onClick={() => onBook(b.slug)} aria-label={`${pick(b.title)}, ${num(year)}`} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) go(k); }}>
                  <Cover book={b} />
                </button>
              ))}
            </li>
          ))}
        </ol>
        <Said books={YEARS[year].books} />
      </div>
    </section>
  );
}

/** One still page, as at the front of a book: his years down the side, and the titles of each. A title that is pointed at shows its cover. */
function Index({ onBook }: Ways) {
  const { pick, num } = useLang();
  const [over, setOver] = useState(ROW[ROW.length - 1].book.slug);
  return (
    <section id="years" data-ground="about" className="sec one years-index" data-block aria-label={pick(TITLE)}>
      <ol>
        {YEARS.map(({ year, books }) => (
          <li key={year}>
            <span className="title-2">{num(year)}</span>
            <span className="years-titles">
              {books.map((b) => <button key={b.slug} lang="bn" className="title-2" data-over={over === b.slug || undefined} onPointerEnter={() => setOver(b.slug)} onFocus={() => setOver(b.slug)} onClick={() => onBook(b.slug)}>{b.title.bn}</button>)}
            </span>
          </li>
        ))}
      </ol>
      <div className="years-shown" aria-hidden>{BOOKS.map((b) => <span key={b.slug} data-over={over === b.slug || undefined}><Cover book={b} /></span>)}</div>
    </section>
  );
}

/** For less motion, and where the window is too low to hold a scene. */
function Still({ onBook }: Ways) {
  const { pick, num } = useLang();
  return (
    <section id="years" data-ground="about" className="sec" data-block aria-label={pick(TITLE)}>
      <ol className="years-still">
        {YEARS.map(({ year, books }) => (
          <li key={year}>
            <p className="years-number">{num(year)}</p>
            <div className="years-books">{books.map((b) => <button key={b.slug} onClick={() => onBook(b.slug)} aria-label={`${pick(b.title)}, ${num(year)}`}><Cover book={b} /></button>)}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Scrolling down moves along the years: the number turns like the counter of an old radio, and each year's covers pass under it. */
function AsItWas({ onBook, onGo }: Ways) {
  const { L, pick, num } = useLang();
  const still = useReducedMotion();
  const wrap = useRef<HTMLElement>(null), track = useRef<HTMLOListElement>(null), wheels = useRef<Dial>({ els: [], x: 0 });
  const col = useRef(0);
  const place = useRef((_: number) => {});
  place.current = (p) => {
    const el = track.current;
    if (!el || still) return;
    const t = p * LAST_YEAR, i0 = Math.min(LAST_YEAR - 1, Math.floor(t)), r = t - i0, w = col.current;
    const x = i0 + 0.18 * r + 0.82 * turned(r); // it lingers on a year, and moves on in between
    put(el, "transform", `translate3d(${(-x * w).toFixed(1)}px, 0, 0)`);
    // the number clicks over by itself, halfway: wherever the page stops, it shows a whole year
    turn(wheels.current, x);
    ([...el.children] as HTMLElement[]).forEach((li, i) => {
      const d = i - x, far = Math.abs(d), out = far > 1.15;
      // one year at a time: the one you are on stands alone. A faded one stays in the tab order, and
      // tabbing to it brings the page to it; meanwhile it takes no presses.
      const near = 1 - smoother(0.3, 0.86, far);
      put(li, "visibility", out ? "hidden" : "visible");
      put(li, "opacity", near.toFixed(3));
      put(li, "pointerEvents", near < 0.4 ? "none" : "auto");
      if (out) return;
      li.querySelectorAll<HTMLElement>("[data-part]").forEach((part) => {
        const k = Number(part.dataset.part); // each cover a little ahead of the one before
        put(part, "transform", `translate3d(${(d * w * (0.06 + 0.12 * k)).toFixed(1)}px, 0, 0)`);
      });
      lightAt(li, 0.5 - d * 0.5);
    });
  };
  useLean(track);
  useScrub(wrap, PINNED_SCENE, (p) => place.current(p));
  useLayoutEffect(() => {
    if (still) return;
    const measure = () => {
      col.current = (track.current!.firstElementChild as HTMLElement).offsetWidth;
      wrap.current!.style.height = `calc(100svh + ${Math.round(col.current * LAST_YEAR)}px)`;
    };
    measure();
    const see = new ResizeObserver(measure);
    see.observe(track.current!.firstElementChild!);
    return () => see.disconnect();
  }, [still]);
  const go = (i: number) => {
    const el = wrap.current!;
    onGo(el.getBoundingClientRect().top + window.scrollY + ((el.offsetHeight - window.innerHeight) * i) / LAST_YEAR);
  };
  return (
    <section ref={wrap} id="years" data-ground="about" className="relative z-30" data-block aria-label={L("His books by year", "সাল ধরে ওঁর বই")}>
      <div className={still ? "sec" : "stage years"}>
        {!still && <Wheels at={wheels} />}
        <ol ref={track} className={still ? "years-still" : "years-track"}>
          {YEARS.map(({ year, books }, i) => (
            <li key={year}>
              <p className={still ? "years-number" : "sr-only"}>{num(year)}</p>
              <div className="years-books">
                {books.map((b, j) => (
                  <button
                    key={b.slug} data-part={j} style={{ "--way": j % 2 ? -1 : 1 } as CSSProperties} onClick={() => onBook(b.slug)} aria-label={`${pick(b.title)}, ${num(year)}`}
                    onFocus={(e) => { if (!still && e.currentTarget.matches(":focus-visible")) go(i); }}
                  >
                    <Cover book={b} />
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
