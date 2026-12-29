import { useEffect, useLayoutEffect, useReducer, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from "react";
import { BOOKS, thickness, type Book } from "../site.config";
import { digits, useLang } from "../i18n";
import { sound } from "../audio";
import { BOOK_H, BOOK_W, NATIVE, lerp } from "../stageState";
import { onFonts, widthOf } from "../components/Lettering";
import { Cover, lightAt } from "../components/Paper";
import { Skip } from "../components/Icons";
import { damp, moving, put, smoother, type Damped } from "../motion";
import { STEPS } from "../scrub";
import { PINNED_SCENE, useScrub, useStill } from "../components/Reveal";

/** The books in the order they came out, and the years he published in. */
const ROW = [...BOOKS].sort((a, b) => a.year - b.year);
const YEARS = [...new Set(ROW.map((b) => b.year))];
const LAST_YEAR = YEARS.length - 1;
const placesOf = (year: number) => ROW.flatMap((b, i) => (b.year === year ? [i] : []));
/** For each book, the places of the books of its year. */
const MATES = ROW.map((b) => placesOf(b.year));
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
const EARLY = 0.36; // of the way to the next year: there it comes round, while the finger is still on the page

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

/** Whether the fullest year does not fit side by side, before anything can be measured. The sizes are those of `.years` in index.css. */
const fewer = () => {
  const w = window.innerWidth, side = w < 768 ? 20 : 40;
  return w <= 1100 && FULLEST * Math.min(0.4 * window.innerHeight, 0.74 * w) > w - 2 * side + 1;
};
/**
 * Every book he has written stands on one shelf, spine out. As the page is scrolled the year moves on,
 * and the books of that year turn round to show their covers while the last ones turn back. The page
 * only says which year it is: the turning runs by itself, so nothing is ever left half way. One scroll
 * is one year, on every screen (`turner.ts`). In a narrow window the covers of a full year lie over
 * one another, and a tap, or a finger drawn across them, brings the next one forward.
 */
function Shelf({ onBook, onGo }: Ways) {
  const { L, lang, pick, num } = useLang();
  const wrap = useRef<HTMLElement>(null), row = useRef<HTMLOListElement>(null), drums = useRef<(HTMLSpanElement | null)[]>([]);
  const size = useRef({ h: 0, all: 0 }), figures = useRef<number[][]>([]);
  const turns = useRef<Damped[]>(ROW.map((b) => ({ v: b.year === YEARS[0] ? 1 : 0, vel: 0 })));
  const wheels = useRef<Damped[]>(WHEELS.map(() => ({ v: 0, vel: 0 })));
  const fores = useRef<Damped[]>(ROW.map((_, i) => ({ v: i === MATES[i][0] ? 1 : 0, vel: 0 }))); // how far each has come forward
  const since = useRef(0), first = useRef(true);
  const [single, setSingle] = useState(fewer), [now, setNow] = useState(0), [picked, setPicked] = useState(0), [over, setOver] = useState<number | null>(null);
  const [, again] = useReducer((n: number) => n + 1, 0);
  useSpines(row, wrap);

  const year = YEARS[now], facing = placesOf(year), ahead = facing.includes(picked) ? picked : facing[0]; // `ahead`: the one in front, where they overlap
  const was = useRef<number | null>(null);
  const scene = useScrub(wrap, PINNED_SCENE, (p) => {
    const at = p * LAST_YEAR, way = at - (was.current ?? at), near = Math.round(at);
    if (was.current !== null && !way) return;
    was.current = at;
    setNow(!way || Math.abs(at - near) < 0.02 ? near : way > 0 ? Math.floor(at + 1 - EARLY) : Math.ceil(at - 1 + EARLY));
  });
  useLayoutEffect(() => {
    STEPS.scene = scene.current;
    STEPS.count = LAST_YEAR;
    return () => { STEPS.scene = null; };
  }, [scene]);

  /** Everything where it belongs, from how far each book and each figure has come round. */
  const draw = useRef(() => {});
  draw.current = () => {
    const el = row.current, { h, all } = size.current;
    if (!el || !h) return;
    let x = 0, from = 0, mid = 0, sum = 0;
    const spots = ROW.map((b, i) => {
      const t = turns.current[i].v, a = (t * Math.PI) / 2, air = AIR * h * t, mates = MATES[i], end = i === mates[mates.length - 1];
      const spine = thick(b) * h * Math.cos(a), cover = WIDE * h * Math.sin(a), lap = single && !end; // where they have no room side by side, each lies over the edge of the one before
      const left = x + (single && i !== mates[0] ? 0 : air);
      if (i === mates[0]) from = left;
      x = left + spine + (lap ? Math.min((WIDE + 2 * AIR) * h, (all - WIDE * h) / (mates.length - 1)) * Math.sin(a) : cover + air);
      if (end) { mid += (t * (from + left + spine + cover)) / 2; sum += t; }
      return { t, left, spine, wide: spine + cover };
    });
    const start = single ? all / 2 - mid / (sum || 1) : (all - x) / 2;
    ([...el.children] as HTMLElement[]).forEach((li, i) => {
      const { t, left, spine, wide } = spots[i], back = single ? 1 - fores.current[i].v : 0, [face, name] = li.firstElementChild!.children as unknown as HTMLElement[], [side, front] = face.children as unknown as HTMLElement[];
      put(li, "visibility", start + left + wide < -90 || start + left > all + 90 ? "hidden" : "visible"); // beyond the edge of a narrow window
      put(li, "transform", `translate3d(${(start + left).toFixed(2)}px, 0, 0)${back && t ? ` scale(${(1 - 0.06 * back * t).toFixed(4)})` : ""}`);
      put(li, "zIndex", single && t > 0.02 ? String(20 - Math.abs(i - ahead)) : "auto");
      put(face, "transform", `translate3d(${spine.toFixed(2)}px, 0, 0) rotateY(${(-90 * t).toFixed(2)}deg)`);
      put(side, "visibility", t > 0.996 ? "hidden" : "inherit");
      put(front, "visibility", t < 0.004 ? "hidden" : "inherit");
      put(side, "--dark", (0.75 * t).toFixed(3));
      put(front, "--dark", Math.max(0.7 * (1 - t) ** 1.5, 0.26 * back * t).toFixed(3));
      put(name, "opacity", (smoother(0.72, 1, t) * (1 - back)).toFixed(3));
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
  const want = useRef({ facing, ahead, digits: WHEELS.map(() => 0) });
  want.current = { facing, ahead, digits: WHEELS.map(({ at }) => at[now]) };
  const run = useRef((dt: number) => {
    since.current += dt;
    let still = true;
    const go = (o: Damped, to: number, time: number) => {
      if (Math.abs(o.v - to) < 0.0015 && Math.abs(o.vel) < 0.01) { o.v = to; o.vel = 0; return; }
      damp(o, to, time, dt);
      still = false;
    };
    const { facing: out, ahead: fore, digits: figs } = want.current;
    // the old ones start back at once; the new ones follow, each a moment after the one before
    turns.current.forEach((o, i) => {
      const n = out.indexOf(i);
      if (n >= 0 && o.v < 0.5 && since.current < 0.06 + 0.07 * n) { still = false; return; }
      go(o, n < 0 ? 0 : 1, TURN);
    });
    for (const i of out) go(fores.current[i], i === fore ? 1 : 0, 0.16);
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
  }, [now, ahead, single]);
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

  const heard = useRef(0);
  useEffect(() => { if (now !== heard.current) sound.year(facing.length, now - heard.current); heard.current = now; }, [now]); // eslint-disable-line react-hooks/exhaustive-deps

  /** One of the books of this year is brought forward. */
  const bring = (i: number) => { if (i !== ahead) sound.shelf(i > ahead ? 1 : -1, 0.8); setPicked(i); };
  const goTo = (i: number) => {
    const { from, to } = scene.current!, k = YEARS.indexOf(ROW[i].year);
    if (k === now) bring(i); else setPicked(i);
    if (k !== now) onGo(from + ((to - from) * k) / LAST_YEAR);
  };
  // a finger drawn across the covers of a year
  const press = useRef({ x: 0, y: 0, drawn: false });
  const down = (e: PointerEvent) => { press.current = { x: e.clientX, y: e.clientY, drawn: false }; };
  const up = (e: PointerEvent) => {
    const { x, y } = press.current, dx = e.clientX - x, next = facing[facing.indexOf(ahead) - Math.sign(dx)];
    if (!single || Math.abs(dx) < 28 || Math.abs(dx) < Math.abs(e.clientY - y) * 1.3) return;
    press.current.drawn = true;
    if (next !== undefined) bring(next);
  };
  const skip = () => { const el = wrap.current!; onGo(el.getBoundingClientRect().bottom + window.scrollY); };
  return (
    <div className="years-place">
    <section ref={wrap} id="years" data-ground="about" className="years-scene relative z-30" data-single={single || undefined} data-block aria-label={pick(TITLE)}>
      <div className="stage years" style={{ "--fullest": FULLEST } as CSSProperties}>
        <p className="sr-only" aria-live="polite">{num(year)}</p>
        <div className="years-head"><h2 className="title-2">{pick(TITLE)}</h2><Number drums={drums} /></div>
        <ol ref={row} className="years-row" data-over={over !== null || undefined} onPointerLeave={() => setOver(null)} onPointerDown={down} onPointerUp={up}>
          {ROW.map((book, i) => {
            const out = facing.includes(i);
            return (
              <li key={book.slug} style={{ "--thick": thick(book), "--cloth": book.cloth } as CSSProperties}>
                <button
                  data-out={out || undefined} data-over={over === i || undefined} aria-label={`${pick(book.title)}, ${num(book.year)}`}
                  onPointerEnter={(e) => { if (e.pointerType === "mouse") setOver(out ? null : i); }}
                  onClick={(e) => { setOver(null); if (e.detail && press.current.drawn) return; if (out && (!single || i === ahead)) onBook(book.slug); else goTo(i); }}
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
    {NATIVE && YEARS.map((y, i) => <i key={y} className="stop" style={{ top: `calc((100% - var(--win)) * ${i / LAST_YEAR})` }} aria-hidden />)}
    </div>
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
