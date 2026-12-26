import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { bookBySlug, groupOf, type Arrange } from "../site.config";
import { S, clamp01, isNarrow } from "../stageState";
import { DECK } from "../motion";
import { setStatic } from "../audio";
import { useLang } from "../i18n";
import { Cover } from "./Paper";
import { Arrow } from "./Icons";

/**
 * A radio dial with nothing on it but its stations: one fine mark to a book, in the order of
 * the shelf, with a little more room where one group ends and the next begins. The needle
 * glides to the book in front. Marks rise under the cursor and say which book they are.
 * Drag along it, click a mark, or use the arrows.
 */
export default function Dial({
  current, order, arrange, onTune, hidden, soundOn,
}: {
  current: string;
  order: string[];
  arrange: Arrange;
  onTune: (slug: string) => void;
  hidden: boolean;
  soundOn: boolean;
}) {
  const { L, num, pick } = useLang();
  const [narrow, setNarrow] = useState(isNarrow);
  useEffect(() => {
    const on = () => setNarrow(isNarrow());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  const n = order.length, index = Math.max(0, order.indexOf(current));
  const [peek, setPeek] = useState<number | null>(null); // the book being pointed at

  /** Where each mark stands, in px from the first. */
  const xs = useMemo(() => {
    const step = narrow ? 13 : 20, part = narrow ? 8 : 14;
    let x = 0;
    return order.map((slug, i) => {
      if (i) x += step + (groupOf(bookBySlug(slug), arrange).id !== groupOf(bookBySlug(order[i - 1]), arrange).id ? part : 0);
      return x;
    });
  }, [order, arrange, narrow]);

  const face = useRef<HTMLDivElement>(null);
  const needle = useRef<HTMLSpanElement>(null);
  const marks = useRef<(HTMLSpanElement | null)[]>([]);
  const st = useRef({ x: xs[index], v: 0, to: xs[index], held: false, raf: 0, last: 0, mouse: null as number | null, glow: 0 }).current;
  const live = useRef({ soundOn, xs });
  live.current = { soundOn, xs };

  const nearest = (x: number) => {
    let best = 0;
    xs.forEach((at, i) => { if (Math.abs(at - x) < Math.abs(xs[best] - x)) best = i; });
    return best;
  };

  const draw = useRef(() => {});
  draw.current = () => {
    const { xs, soundOn } = live.current;
    let off = Infinity;
    xs.forEach((at, i) => {
      const el = marks.current[i];
      off = Math.min(off, Math.abs(at - st.x));
      if (!el) return;
      const d = st.mouse === null ? 99 : (at - st.mouse) / 26, near = Math.exp(-d * d) * st.glow;
      el.style.transform = `translate3d(${at}px, 0, 0) scaleY(${(0.42 + 0.58 * near).toFixed(3)})`;
      el.style.opacity = (0.55 + 0.45 * near).toFixed(3);
    });
    if (needle.current) needle.current.style.transform = `translate3d(${st.x.toFixed(2)}px, 0, 0)`;
    setStatic(soundOn, clamp01((off - 0.8) / 7));
  };

  /** Swings to the wanted mark: a spring that goes hardly past it. */
  const run = useRef(() => {});
  run.current = () => {
    if (st.raf) return;
    st.last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.032, (now - st.last) / 1000);
      st.last = now;
      if (S.reduced) { st.x = st.to; st.v = 0; }
      const stiff = st.held ? 420 : 120, brake = st.held ? 40 : 18;
      for (let k = 0; k < 4; k++) {
        st.v += (stiff * (st.to - st.x) - brake * st.v) * (dt / 4);
        st.x += st.v * (dt / 4);
      }
      if (Math.abs(st.to - st.x) < 0.05 && Math.abs(st.v) < 0.5) { st.x = st.to; st.v = 0; }
      const glow = st.mouse === null ? 0 : 1;
      st.glow += (glow - st.glow) * (1 - Math.exp(-12 * dt));
      if (Math.abs(glow - st.glow) < 0.01) st.glow = glow;
      draw.current();
      st.raf = st.held || st.x !== st.to || st.glow !== glow ? requestAnimationFrame(frame) : 0;
    };
    st.raf = requestAnimationFrame(frame);
  };
  useEffect(() => () => { cancelAnimationFrame(st.raf); st.raf = 0; setStatic(false, 0); }, [st]);

  // follow the rest of the site, and stay put when the marks themselves change
  const was = useRef(xs);
  useLayoutEffect(() => {
    if (was.current !== xs) { was.current = xs; st.x = xs[index]; st.v = 0; }
    if (!st.held) st.to = xs[index];
    run.current();
    draw.current();
  }, [index, xs, st]);

  const tune = (i: number) => {
    const at = ((i % n) + n) % n;
    st.to = xs[at];
    run.current();
    if (at !== index) onTune(order[at]);
  };

  // ── point, drag, click ──
  const at = (e: { clientX: number }) => e.clientX - face.current!.getBoundingClientRect().left;
  const down = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    st.held = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    move(e);
  };
  const move = (e: React.PointerEvent) => {
    const x = at(e);
    if (e.pointerType !== "touch" || st.held) { st.mouse = x; setPeek(nearest(x)); }
    if (st.held) st.to = Math.max(0, Math.min(xs[n - 1], x));
    run.current();
  };
  const up = (e: React.PointerEvent) => {
    if (!st.held) return;
    st.held = false;
    if (e.pointerType === "touch") leave();
    tune(nearest(at(e)));
  };
  const leave = () => { if (st.held) return; st.mouse = null; setPeek(null); run.current(); };

  const onKey = (e: React.KeyboardEvent) => {
    const firsts = order.map((_, i) => i).filter((i) => !i || xs[i] - xs[i - 1] > (narrow ? 14 : 21));
    const mine = firsts.filter((i) => i <= index).length - 1;
    const to = e.key === "ArrowRight" || e.key === "ArrowUp" ? index + 1
      : e.key === "ArrowLeft" || e.key === "ArrowDown" ? index - 1
      : e.key === "PageUp" ? firsts[(mine + 1) % firsts.length]
      : e.key === "PageDown" ? firsts[(mine - 1 + firsts.length) % firsts.length]
      : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to === null) return;
    e.preventDefault();
    e.stopPropagation();
    tune(to);
  };

  const b = bookBySlug(order[index] ?? current), seen = peek === null ? null : bookBySlug(order[peek]);
  return (
    <div ref={(el) => { DECK.dial = el; }}>
      <div className="dial" data-block style={{ opacity: hidden ? 0 : 1, pointerEvents: hidden ? "none" : undefined, visibility: hidden ? "hidden" : "visible" }}>
        <button className="hit link" tabIndex={hidden ? -1 : 0} onClick={() => tune(index - 1)} aria-label={L("Previous book", "আগের বই")}><Arrow dir="left" /></button>
        <div
          ref={face}
          role="slider"
          tabIndex={hidden ? -1 : 0}
          aria-label={L("Tune to a book", "বই খুঁজুন")}
          aria-valuemin={1}
          aria-valuemax={n}
          aria-valuenow={index + 1}
          aria-valuetext={`${b.title.en}, ${groupOf(b, "room").name.en}`}
          className="dial-face"
          style={{ width: xs[n - 1] + 1 }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => { st.held = false; leave(); st.to = xs[index]; run.current(); }}
          onPointerLeave={leave}
          onKeyDown={onKey}
        >
          {order.map((slug, i) => <span key={slug} ref={(el) => { marks.current[i] = el; }} className="dial-mark" />)}
          <span ref={needle} className="dial-needle" />
          {seen && !hidden && (
            <span className="dial-peek" style={{ left: xs[peek!] }} aria-hidden>
              <span key={seen.slug} className="dial-card">
                <Cover book={seen} />
                <span lang="bn" className="title-3">{seen.title.bn}</span>
                <span className="label">{num(pick(groupOf(seen, arrange).name))}</span>
              </span>
            </span>
          )}
        </div>
        <button className="hit link" tabIndex={hidden ? -1 : 0} onClick={() => tune(index + 1)} aria-label={L("Next book", "পরের বই")}><Arrow dir="right" /></button>
      </div>
    </div>
  );
}
