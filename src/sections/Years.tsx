import { useEffect, useLayoutEffect, useReducer, useRef, useState, type CSSProperties, type RefObject } from "react";
import { BOOKS, thickness, type Book } from "../site.config";
import { digits, useLang } from "../i18n";
import { BOOK_H, BOOK_W, lerp, winPx } from "../stageState";
import { onFonts, widthOf } from "../components/Lettering";
import { Cover, lightAt } from "../components/Paper";
import { Skip } from "../components/Icons";
import { damp, moving, put, smoother, type Damped } from "../motion";
import { PINNED_SCENE, useScrub, useStill } from "../components/Reveal";

/** The books in the order they came out, and the years he published in. */
const ROW = [...BOOKS].sort((a, b) => a.year - b.year);
const YEARS = [...new Set(ROW.map((b) => b.year))];
const placesOf = (year: number) => ROW.flatMap((b, i) => (b.year === year ? [i] : []));
const thick = (b: Book) => thickness(b) / BOOK_H, WIDE = BOOK_W / BOOK_H; // as shares of a book's height
/** Room on either side of a book that faces the reader, as a share of its height. */
const AIR = 0.03;
/** How wide the shelf gets, in heights of a book, in the fullest year. */
const FULLEST = Math.max(...YEARS.map((y) => ROW.reduce((w, b) => w + (b.year === y ? WIDE + 2 * AIR : thick(b)), 0)));

/** The figures each place of the number needs, and which of them each year shows. */
const WHEELS = [0, 1, 2, 3].map((place) => {
  const all = YEARS.map((y) => String(y)[place]), figures = all.filter((f, i) => f !== all[i - 1]);
  let n = 0;
  return { figures, at: all.map((f, i) => (i && f !== all[i - 1] ? ++n : n)) };
});

type Ways = { onBook: (slug: string) => void; onGo: (y: number) => void };
const TITLE = { en: "Books by year", bn: "সাল অনুযায়ী বই" };
const TURN = 0.3, WHEEL = 0.26; // how long a book, and a figure, takes to come round: about twice this, in seconds

export default function Years(ways: Ways) {
  return useStill() ? <Still {...ways} /> : <Shelf {...ways} />;
}

/** Four small drums, as on an old counter. A figure turns away as the next one comes round. */
function Number({ drums }: { drums: RefObject<(HTMLSpanElement | null)[]> }) {
  const { lang } = useLang();
  return (
    <p className="years-number years-drums" aria-hidden>
      {WHEELS.map(({ figures }, i) => <span key={i} ref={(el) => { drums.current[i] = el; }}>{figures.map((f, j) => <span key={j}>{digits(f, lang)}</span>)}</span>)}
    </p>
  );
}

/** The printed spine, drawn as on the 3D book and at the size it is seen. */
function useSpines(row: RefObject<HTMLElement | null>, wrap: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let gone = false;
    const near = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      const { drawSpine, loadCover, loadFonts } = await import("../textures");
      await loadFonts();
      for (const [i, b] of ROW.entries()) {
        if (b.cover.spine) await loadCover(b);
        const at = row.current?.children[i]?.querySelector(".years-spine");
        if (gone || !at) return;
        const c = drawSpine(b, at.clientHeight * Math.min(2, window.devicePixelRatio || 1));
        c.className = "years-print";
        at.prepend(c);
        await new Promise((r) => setTimeout(r, 0)); // one at a time, between frames
      }
    }, { rootMargin: "150% 0px" });
    near.observe(wrap.current!);
    return () => { gone = true; near.disconnect(); row.current?.querySelectorAll(".years-print").forEach((c) => c.remove()); };
  }, [row, wrap]);
}

/** Whether there is room for one cover only, before anything can be measured: the scene is higher then, and whoever
    comes back to a place below it must land on that place. The sizes are those of `.years` in index.css. */
const fewer = () => {
  const w = window.innerWidth, side = w < 768 ? 20 : 40;
  return w <= 1100 && FULLEST * Math.min(0.4 * window.innerHeight, 0.74 * w) > w - 2 * side + 1;
};
/**
 * Every book he has written stands on one shelf, spine out. As the page is scrolled the year moves on,
 * and the books of that year turn round to show their covers while the last ones turn back. The page
 * only says which year it is: the turning runs by itself, so nothing is ever left half way. A narrow
 * window has room for one cover, so there the books turn out one after another.
 */
function Shelf({ onBook, onGo }: Ways) {
  const { L, lang, pick, num } = useLang();
  const wrap = useRef<HTMLElement>(null), row = useRef<HTMLOListElement>(null), drums = useRef<(HTMLSpanElement | null)[]>([]);
  const size = useRef({ h: 0, all: 0 }), figures = useRef<number[][]>([]);
  const turns = useRef<Damped[]>(ROW.map((b) => ({ v: b.year === YEARS[0] ? 1 : 0, vel: 0 })));
  const wheels = useRef<Damped[]>(WHEELS.map(() => ({ v: 0, vel: 0 })));
  const since = useRef(0), first = useRef(true);
  const [single, setSingle] = useState(fewer), [step, setStep] = useState(0), [over, setOver] = useState<number | null>(null);
  const [, again] = useReducer((n: number) => n + 1, 0);
  useSpines(row, wrap);

  const last = (single ? ROW : YEARS).length - 1, now = Math.min(step, last);
  const facing = single ? [now] : placesOf(YEARS[now]), year = ROW[facing[0]].year;
  useScrub(wrap, PINNED_SCENE, (p) => setStep(Math.round(p * last)));

  /** Everything where it belongs, from how far each book and each figure has come round. */
  const draw = useRef(() => {});
  draw.current = () => {
    const el = row.current, { h, all } = size.current;
    if (!el || !h) return;
    let x = 0, mid = 0, sum = 0;
    const spots = ROW.map((b, i) => {
      const t = turns.current[i].v, a = (t * Math.PI) / 2, air = AIR * h * t;
      const spine = thick(b) * h * Math.cos(a), cover = WIDE * h * Math.sin(a), left = x + air;
      x = left + spine + cover + air;
      mid += t * (left + spine + cover / 2);
      sum += t;
      return { t, left, spine, wide: spine + cover };
    });
    const start = single ? all / 2 - mid / (sum || 1) : (all - x) / 2;
    ([...el.children] as HTMLElement[]).forEach((li, i) => {
      const { t, left, spine, wide } = spots[i], [face, name] = li.firstElementChild!.children as unknown as HTMLElement[], [side, front] = face.children as unknown as HTMLElement[];
      put(li, "visibility", start + left + wide < -90 || start + left > all + 90 ? "hidden" : "visible"); // beyond the edge of a narrow window
      put(li, "transform", `translate3d(${(start + left).toFixed(2)}px, 0, 0)`);
      put(face, "transform", `translate3d(${spine.toFixed(2)}px, 0, 0) rotateY(${(-90 * t).toFixed(2)}deg)`);
      put(side, "visibility", t > 0.996 ? "hidden" : "inherit");
      put(front, "visibility", t < 0.004 ? "hidden" : "inherit");
      put(side, "--dark", (0.75 * t).toFixed(3));
      put(front, "--dark", (0.7 * (1 - t) ** 1.5).toFixed(3));
      put(name, "opacity", smoother(0.72, 1, t).toFixed(3));
      lightAt(front, 0.1 + 0.8 * t);
    });
    drums.current.forEach((drum, i) => {
      const w = figures.current[i], { v } = wheels.current[i];
      if (!drum || !w) return;
      const k = Math.min(w.length - 1, Math.floor(v));
      put(drum, "width", `${lerp(w[k], w[k + 1] ?? w[k], v - k).toFixed(4)}em`);
      ([...drum.children] as HTMLElement[]).forEach((f, j) => {
        const d = j - v, far = Math.abs(d);
        put(f, "visibility", far > 0.98 ? "hidden" : "visible");
        put(f, "opacity", (1 - smoother(0.1, 0.8, far)).toFixed(3));
        put(f, "transform", `translate(-50%, ${(d * 52).toFixed(2)}%) rotateX(${(-d * 62).toFixed(2)}deg)`);
      });
    });
  };

  // the turning itself: one frame of it, for as long as anything is still on its way
  const want = useRef({ facing, digits: WHEELS.map(() => 0) });
  want.current = { facing, digits: WHEELS.map(({ at }) => at[YEARS.indexOf(year)]) };
  const run = useRef((dt: number) => {
    since.current += dt;
    let still = true;
    const go = (o: Damped, to: number, time: number) => {
      if (Math.abs(o.v - to) < 0.0015 && Math.abs(o.vel) < 0.01) { o.v = to; o.vel = 0; return; }
      damp(o, to, time, dt);
      still = false;
    };
    const { facing: out, digits: figs } = want.current;
    // the old ones start back at once; the new ones follow, each a moment after the one before
    turns.current.forEach((o, i) => {
      const n = out.indexOf(i);
      if (n >= 0 && o.v < 0.5 && since.current < 0.06 + 0.07 * n) { still = false; return; }
      go(o, n < 0 ? 0 : 1, TURN);
    });
    wheels.current.forEach((o, i) => go(o, figs[i], WHEEL));
    draw.current();
    if (still) moving.delete(run.current);
  });
  useEffect(() => {
    since.current = 0;
    if (first.current) { // wherever the page is opened, the right year is simply there
      first.current = false;
      const { facing: out, digits: figs } = want.current;
      turns.current.forEach((o, i) => { o.v = out.includes(i) ? 1 : 0; o.vel = 0; });
      wheels.current.forEach((o, i) => { o.v = figs[i]; o.vel = 0; });
    }
    moving.add(run.current);
  }, [now, single]);
  useEffect(() => { const f = run.current; return () => { moving.delete(f); }; }, []);

  useEffect(() => onFonts(again), []);
  useLayoutEffect(() => { // in another language, or typeface, the figures have other widths
    figures.current = WHEELS.map(({ figures: f }) => f.map((c) => widthOf(digits(c, lang), lang)));
    draw.current();
  });
  useLayoutEffect(() => {
    const el = row.current!;
    const measure = () => {
      const h = el.offsetHeight, all = el.offsetWidth;
      if (!h) return;
      size.current = { h, all };
      setSingle(FULLEST * h > all + 1);
      draw.current();
    };
    measure();
    const see = new ResizeObserver(measure);
    see.observe(el);
    return () => see.disconnect();
  }, []);

  const goTo = (i: number) => {
    const el = wrap.current!, k = single ? i : YEARS.indexOf(ROW[i].year);
    onGo(el.getBoundingClientRect().top + window.scrollY + ((el.offsetHeight - winPx()) * k) / last);
  };
  const skip = () => { const el = wrap.current!; onGo(el.getBoundingClientRect().bottom + window.scrollY); };
  return (
    <section ref={wrap} id="years" data-ground="about" className="years-scene relative z-30" data-single={single || undefined} data-block aria-label={pick(TITLE)}>
      <div className="stage years" style={{ "--fullest": FULLEST } as CSSProperties}>
        <p className="sr-only" aria-live="polite">{num(year)}</p>
        <div className="years-head"><h2 className="title-2">{pick(TITLE)}</h2><Number drums={drums} /></div>
        <ol ref={row} className="years-row" data-over={over !== null || undefined} onPointerLeave={() => setOver(null)}>
          {ROW.map((book, i) => {
            const out = facing.includes(i);
            return (
              <li key={book.slug} style={{ "--thick": thick(book), "--cloth": book.cloth } as CSSProperties}>
                <button
                  data-out={out || undefined} data-over={over === i || undefined} aria-label={`${pick(book.title)}, ${num(book.year)}`}
                  onPointerEnter={(e) => { if (e.pointerType === "mouse") setOver(out ? null : i); }}
                  onClick={() => { setOver(null); if (out) onBook(book.slug); else goTo(i); }}
                  onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) goTo(i); }}
                >
                  <span className="years-turn"><span className="years-spine" /><span className="years-front"><Cover book={book} /></span></span>
                  <span className="years-name">{pick(book.title)}</span>
                  <span className="years-tip">{pick(book.title)}, {num(book.year)}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <button className="years-skip act" onClick={skip}>{L("Skip the years", "সালগুলো পেরিয়ে যান")}<Skip /></button>
      </div>
    </section>
  );
}

/** For less motion, and where the window is too low to hold a scene. */
function Still({ onBook }: Ways) {
  const { pick, num } = useLang();
  return (
    <section id="years" data-ground="about" className="sec" data-block aria-label={pick(TITLE)}>
      <h2 className="side-title mb-16">{pick(TITLE)}</h2>
      <ol className="years-still">
        {YEARS.map((year) => (
          <li key={year}>
            <p className="years-number">{num(year)}</p>
            <div className="years-books">{placesOf(year).map((i) => <button key={i} onClick={() => onBook(ROW[i].slug)} aria-label={`${pick(ROW[i].title)}, ${num(year)}`}><Cover book={ROW[i]} /></button>)}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
