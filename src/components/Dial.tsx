import { Cover } from "./Paper";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { FORMS, bookBySlug, groupOf, type Arrange } from "../site.config";
import { S, clamp01, isNarrow } from "../stageState";
import { DECK } from "../motion";
import { setStatic } from "../audio";
import { useLang } from "../i18n";
import { Arrow } from "./Icons";

const TICKS = 10; // from one book to the next
const BESIDE = 0.66; // size of a title beside the needle, next to one under it
const bell = (x: number, w: number) => Math.exp(-(x * x) / (2 * w * w));

/**
 * A radio dial with one station per book, in the order of the shelf and going round
 * without an end, as the shelf does. The needle stays in the middle; the titles and the
 * scale slide under it, and whatever comes near the needle grows, as if under a lens.
 * Drag it, flick it, click a title or a room, or use the arrows.
 */
export default function Dial({
  current, order, arrange, onTune, hidden, half, soundOn,
}: {
  current: string;
  order: string[];
  arrange: Arrange;
  onTune: (slug: string) => void;
  hidden: boolean;
  half: boolean; // on wide screens, only under the picture on the right
  soundOn: boolean;
}) {
  const { L, pick, num } = useLang();
  const [narrow, setNarrow] = useState(isNarrow);
  const index = Math.max(0, order.indexOf(current)), n = order.length;
  const [near, setNear] = useState(index);
  const [peek, setPeek] = useState<{ at: number; x: number } | null>(null); // the cover shown below the dial

  const rooms = useMemo(() => {
    const out: { id: string; name: { en: string; bn: string }; from: number; to: number }[] = [];
    order.forEach((slug, i) => {
      const g = groupOf(bookBySlug(slug), arrange), end = out[out.length - 1];
      if (end?.id === g.id) end.to = i;
      else out.push({ ...g, from: i, to: i });
    });
    return out;
  }, [order, arrange]);

  const root = useRef<HTMLDivElement>(null);
  const needle = useRef<HTMLSpanElement>(null);
  const stops = useRef<(HTMLSpanElement | null)[]>([]);
  const ticks = useRef<(HTMLSpanElement | null)[]>([]);
  const names = useRef<(HTMLSpanElement | null)[]>([]);
  const lines = useRef<(HTMLSpanElement | null)[]>([]);
  const size = useRef({ w: 0, titles: [] as number[], names: [] as number[] }).current;
  // everything is measured in books: x = 3.5 is halfway between the fourth and the fifth,
  // and it keeps counting past the last one, round and round
  const st = useRef({ x: index, v: 0, to: index, held: false, near: index, raf: 0, last: 0, mouse: null as number | null, glow: 0 }).current;
  const live = useRef({ soundOn, n, rooms, narrow });
  live.current = { soundOn, n, rooms, narrow };
  /** The short way round, -n/2 to n/2. */
  const short = (d: number) => { const { n } = live.current; return ((((d + n / 2) % n) + n) % n) - n / 2; };
  const book = (x: number) => { const { n } = live.current; return ((Math.round(x) % n) + n) % n; };

  // ── the lens: from books to pixels, and back ──
  const wide = () => (live.current.narrow ? 178 : 348); // from the needle to the next title
  const step = () => (live.current.narrow ? 128 : 252); // between titles further out
  const px = (u: number) => step() * u + (wide() - step()) * Math.sin((Math.max(-1, Math.min(1, u)) * Math.PI) / 2);
  const books = (x: number) => {
    let lo = -20, hi = 20;
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (px(mid) < x) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  };

  const draw = useRef(() => {});
  draw.current = () => {
    const edge = size.w / 2, { x } = st, side = live.current.narrow ? 12 : 62; // the arrows' room
    const lensAt = (u: number) => { const k = 1 - clamp01(Math.abs(u)); return k * k * (3 - 2 * k); };
    const half = (i: number, u: number) => ((size.titles[i] ?? 100) / 2) * (BESIDE + (1 - BESIDE) * lensAt(u));
    const mid = book(x), tuned = half(mid, short(mid - x));
    stops.current.forEach((el, i) => {
      if (!el) return;
      const u = short(i - x), to = px(u), h = half(i, u), lens = lensAt(u);
      // a title is never cut by the edge: it waits there whole, then goes
      const fit = Math.max(0, edge - side - h), at = Math.max(-fit, Math.min(fit, to));
      const clear = i === mid ? 1 : (Math.abs(at) - h - tuned - 20) / 16;
      // nor does it wait on top of the one before it
      const j = book(i - Math.sign(u)), v = short(j - x), free = at === to ? 1 : (Math.abs(at) - h - Math.abs(px(v)) - half(j, v) - 16) / 16;
      const o = clamp01((edge + 24 - Math.abs(to)) / 40) * clamp01(clear) * clamp01(i === mid ? 1 : free);
      el.style.visibility = o ? "visible" : "hidden";
      if (!o) return;
      el.style.transform = `translate(-50%, 0) translate3d(${at.toFixed(2)}px, 0, 0) scale(${(BESIDE + (1 - BESIDE) * lens).toFixed(4)})`;
      el.style.setProperty("--k", lens.toFixed(3));
      el.style.setProperty("--o", o.toFixed(3));
    });
    ticks.current.forEach((el, j) => {
      if (!el) return;
      const at = px(short(j / TICKS - x)), out = Math.abs(at) > edge;
      el.style.visibility = out ? "hidden" : "visible";
      if (out) return;
      const station = j % TICKS === 0;
      const lens = bell(at, 105), mouse = st.mouse === null ? 0 : bell(at - st.mouse, 34) * st.glow;
      const tall = Math.min(1, 0.3 + (station ? 0.26 : 0) + lens * 0.34 + mouse * 0.4);
      el.style.transform = `translate3d(${at.toFixed(2)}px, 0, 0) scaleY(${tall.toFixed(3)})`;
      el.style.opacity = Math.min(1, (station ? 0.85 : 0.36) + lens * 0.35 + mouse * 0.4).toFixed(3);
    });
    live.current.rooms.forEach((g, n) => {
      const name = names.current[n], line = lines.current[n];
      if (!name || !line) return;
      const mid = short((g.from + g.to) / 2 - x), wing = (g.to - g.from) / 2;
      const from = px(mid - wing - 0.44), to = px(mid + wing + 0.44), half = (size.names[n] ?? 60) / 2 + 6;
      const out = to < -edge || from > edge;
      name.style.visibility = line.style.visibility = out ? "hidden" : "visible";
      if (out) return;
      // the name stays under the needle for as long as the needle is in its room
      const at = to - from < half * 2 ? (from + to) / 2 : Math.max(from + half, Math.min(to - half, 0));
      if (Math.abs(at) + half > edge) name.style.visibility = "hidden"; // whole, or not at all
      name.style.transform = `translate(-50%, 0) translate3d(${at.toFixed(2)}px, 0, 0)`;
      line.style.transform = `translate3d(${from.toFixed(2)}px, 0, 0) scaleX(${((to - from) / 100).toFixed(4)})`;
      const on = Math.abs(mid) < wing + 0.5;
      name.toggleAttribute("data-on", on);
      line.toggleAttribute("data-on", on);
    });
    const i = book(x), off = Math.abs(x - Math.round(x));
    if (i !== st.near) { st.near = i; setNear(i); }
    needle.current?.toggleAttribute("data-on", off < 0.06);
    setStatic(live.current.soundOn, clamp01((off - 0.04) / 0.3));
  };

  /** Swings to the wanted book: a spring that goes a little past it. */
  const run = useRef(() => {});
  run.current = () => {
    if (st.raf) return;
    st.last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.032, (now - st.last) / 1000);
      st.last = now;
      if (!st.held) {
        if (S.reduced) { st.x = st.to; st.v = 0; }
        for (let k = 0; k < 4; k++) {
          st.v += (110 * (st.to - st.x) - 16 * st.v) * (dt / 4);
          st.x += st.v * (dt / 4);
        }
        if (Math.abs(st.to - st.x) < 0.0015 && Math.abs(st.v) < 0.02) { st.x = st.to; st.v = 0; }
      }
      const glow = st.mouse === null ? 0 : 1;
      st.glow += (glow - st.glow) * (1 - Math.exp(-14 * dt));
      if (Math.abs(glow - st.glow) < 0.01) st.glow = glow;
      draw.current();
      st.raf = st.held || st.x !== st.to || st.glow !== glow ? requestAnimationFrame(frame) : 0;
    };
    st.raf = requestAnimationFrame(frame);
  };
  useEffect(() => () => { cancelAnimationFrame(st.raf); st.raf = 0; setStatic(false, 0); }, [st]);

  // measured again whenever the room for it, the words or their typeface change
  const lang = L("en", "bn");
  useLayoutEffect(() => {
    const measure = () => {
      size.w = root.current?.clientWidth ?? 0;
      size.names = names.current.map((el) => el?.offsetWidth ?? 60);
      setNarrow(isNarrow());
      // a long title is set a little smaller, so that it keeps clear of its neighbours
      const room = isNarrow() ? 212 : 372;
      size.titles = stops.current.map((el) => {
        const name = el?.firstElementChild as HTMLElement | undefined;
        if (!name) return 100;
        const fit = Math.min(1, room / Math.max(1, name.offsetWidth));
        name.style.setProperty("scale", fit.toFixed(3));
        return name.offsetWidth * fit;
      });
      draw.current();
    };
    measure();
    const see = new ResizeObserver(measure);
    if (root.current) see.observe(root.current);
    void document.fonts?.ready.then(measure);
    return () => see.disconnect();
  }, [size, rooms, lang, narrow]);

  // follow the rest of the site, and stay put when the order itself changes
  const was = useRef(order);
  useEffect(() => {
    if (was.current !== order) { was.current = order; st.x = index; st.v = 0; }
    st.to = Math.round(st.x + short(index - st.x));
    if (!st.held) run.current();
    draw.current();
  }, [index, order, st]);

  const tune = (x: number) => {
    st.to = Math.round(x);
    run.current();
    if (book(x) !== index) onTune(order[book(x)]);
  };
  const tuneTo = (i: number) => tune(st.x + short(i - st.x));

  // ── drag, flick, click ──
  const from = useRef<{ px: number; x: number; moved: boolean; t: number; lx: number; speed: number } | null>(null);
  const middle = (e: { clientX: number }) => {
    const r = root.current!.getBoundingClientRect();
    return e.clientX - (r.left + r.width / 2);
  };
  const down = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    setPeek(null);
    from.current = { px: e.clientX, x: st.x, moved: false, t: e.timeStamp, lx: e.clientX, speed: 0 };
  };
  const move = (e: React.PointerEvent) => {
    const f = from.current;
    if (e.pointerType !== "touch") {
      st.mouse = middle(e);
      run.current();
      if (!f) {
        const i = book(st.x + books(st.mouse));
        const show = i !== near && !(e.target as Element).closest("[data-room]");
        setPeek((p) => (show ? (p?.at === i ? p : { at: i, x: px(short(i - st.x)) }) : null));
      }
    }
    if (!f) return;
    const dx = e.clientX - f.px;
    if (!f.moved && Math.abs(dx) < 5) return;
    if (!f.moved) { f.moved = true; st.held = true; st.v = 0; e.currentTarget.setPointerCapture(e.pointerId); root.current?.setAttribute("data-held", ""); run.current(); }
    f.speed += ((e.clientX - f.lx) / Math.max(1, e.timeStamp - f.t) - f.speed) * 0.6;
    f.lx = e.clientX;
    f.t = e.timeStamp;
    st.x = f.x - dx / (step() * 1.2);
    setPeek({ at: book(st.x), x: 0 });
  };
  const release = () => {
    from.current = null;
    st.held = false;
    root.current?.removeAttribute("data-held");
    setPeek(null);
  };
  const up = (e: React.PointerEvent) => {
    const f = from.current;
    release();
    if (!f) return;
    if (f.moved) {
      const speed = e.timeStamp - f.t > 90 ? 0 : f.speed;
      tune(st.x - Math.max(-2.4, Math.min(2.4, speed * 0.9))); // a flick carries on for a book or two
      return;
    }
    const room = (e.target as Element).closest<HTMLElement>("[data-room]");
    if (room) tuneTo(Number(room.dataset.room));
    else tune(st.x + books(middle(e)));
  };
  const leave = () => { st.mouse = null; if (!st.held) setPeek(null); run.current(); };

  // sideways on a trackpad
  useEffect(() => {
    const el = root.current!;
    let rest = 0;
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // up and down still scrolls the page
      e.preventDefault();
      st.held = true;
      st.v = 0;
      st.x += e.deltaX / 260;
      run.current();
      setPeek({ at: book(st.x), x: 0 });
      clearTimeout(rest);
      rest = window.setTimeout(() => { st.held = false; setPeek(null); settle.current(st.x); }, 150);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => { el.removeEventListener("wheel", wheel); clearTimeout(rest); };
  }, [st]);
  const settle = useRef(tune);
  settle.current = tune;

  const onKey = (e: React.KeyboardEvent) => {
    const room = rooms.findIndex((g) => near >= g.from && near <= g.to);
    const r = rooms.length;
    const to = e.key === "ArrowRight" || e.key === "ArrowUp" ? near + 1
      : e.key === "ArrowLeft" || e.key === "ArrowDown" ? near - 1
      : e.key === "PageUp" ? rooms[(room + 1) % r].from
      : e.key === "PageDown" ? rooms[(room - 1 + r) % r].from
      : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to === null) return;
    e.preventDefault();
    e.stopPropagation();
    tuneTo(to);
  };

  const b = bookBySlug(order[near] ?? current);
  const seen = peek && bookBySlug(order[peek.at]);
  const reach = Math.max(0, size.w / 2 - 150);
  const place = `dial-place ${half ? "dial-half" : ""}`;
  return (
    <div ref={(el) => { DECK.dial = el; }}>
      <div className={`dial ${place}`} data-block style={{ opacity: hidden ? 0 : 1, pointerEvents: hidden ? "none" : "auto", visibility: hidden ? "hidden" : "visible" }}>
        <div
          ref={root}
          role="slider"
          tabIndex={hidden ? -1 : 0}
          aria-label={L("Tune to a book", "বই খুঁজুন")}
          aria-valuemin={1}
          aria-valuemax={order.length}
          aria-valuenow={near + 1}
          aria-valuetext={`${b.title.en}, ${groupOf(b, "room").name.en}`}
          className="dial-face"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => { release(); tuneTo(index); }}
          onPointerLeave={leave}
          onKeyDown={onKey}
        >
          <div className="dial-titles">
            {order.map((slug, i) => {
              const t = bookBySlug(slug).title;
              return (
                <span key={slug} ref={(el) => { stops.current[i] = el; }} className="dial-stop" data-over={peek?.at === i || undefined}>
                  <span lang="bn" className="dial-bn">{t.bn}</span>
                </span>
              );
            })}
          </div>
          <div className="dial-scale" aria-hidden>
            {Array.from({ length: n * TICKS }, (_, j) => (
              <span key={j} ref={(el) => { ticks.current[j] = el; }} className="dial-tick" data-station={(j % TICKS === 0) || undefined} />
            ))}
            {rooms.map((g, n) => (
              <span key={g.id} className="contents">
                <span ref={(el) => { lines.current[n] = el; }} className="dial-line" />
                <span ref={(el) => { names.current[n] = el; }} className="dial-room" data-room={g.from}>{num(pick(g.name))}</span>
              </span>
            ))}
          </div>
          <span ref={needle} className="dial-needle" />
        </div>
        <button className="dial-arrow left-3" onClick={() => tune(st.to - 1)} aria-label={L("Previous book on the dial", "ডায়ালে আগের বই")}><Arrow dir="left" /></button>
        <button className="dial-arrow right-3" onClick={() => tune(st.to + 1)} aria-label={L("Next book on the dial", "ডায়ালে পরের বই")}><Arrow dir="right" /></button>
      </div>

      {/* the book you would tune to */}
      {seen && !hidden && (
        <div className={`dial-peek ${place}`} aria-hidden>
          <div className="dial-card" style={{ left: `calc(50% + ${Math.max(-reach, Math.min(reach, peek.x)).toFixed(0)}px)` }}>
            <Cover book={seen} />
            <div className="min-w-0">
              <p lang="bn" className="title-2 !text-[26px]">{seen.title.bn}</p>
              <p className="label mt-1">{pick(FORMS[seen.form])}, {num(seen.year)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
