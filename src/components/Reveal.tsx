// ─── Things that move as the page is read ───────────────────────────────────
// Bengali letters are joined, so words and lines move here, never single letters.
import { useEffect, useLayoutEffect, useReducer, useRef, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { digits, useLang } from "../i18n";
import { LOW, winPx } from "../stageState";
import { leaning, put, smoother } from "../motion";
import { scrub, type Offset, type Scrub } from "../scrub";
import { onFonts, widthOf } from "./Lettering";

/** While a scene is pinned: 0 as it locks in place, 1 as it lets go. */
export const PINNED_SCENE: Offset = ["start start", "end end"];

const watchLow = (on: () => void) => {
  const mq = window.matchMedia(LOW);
  mq.addEventListener("change", on);
  return () => mq.removeEventListener("change", on);
};
/** Whether the window is too low for words under a book, as on a phone held sideways. */
export const useLow = () => useSyncExternalStore(watchLow, () => window.matchMedia(LOW).matches);
/** Whether a scene is laid out open instead of being played: for less motion, and where the window is too low to hold it. */
export function useStill() {
  const low = useLow();
  return Boolean(useReducedMotion()) || low;
}

/** How far `ref` has been scrolled, 0 to 1, handed to `set` on every change, in the same frame as the page moves. */
export function useScrub(ref: RefObject<HTMLElement | null>, offset: Offset, set: (p: number) => void) {
  const run = useRef(set), at = useRef<Scrub | null>(null), ends = offset.join();
  run.current = set;
  useLayoutEffect(() => {
    if (!ref.current) return;
    const s = (at.current = scrub(ref.current, ends.split(",") as Offset, (p) => run.current(p)));
    return () => { s.stop(); at.current = null; };
  }, [ref, ends]);
  useLayoutEffect(() => { if (at.current) run.current(at.current.p); }); // and again whenever what it moves has changed
  return at;
}

/** Tells `run` when a value handed to it passes `at`: true on the way up, false on the way down. Where it stands at first says nothing. */
export function usePast(at: number, run: (up: boolean) => void) {
  const over = useRef<boolean | null>(null);
  return (v: number) => {
    const now = v > at;
    if (over.current !== null && over.current !== now) run(now);
    over.current = now;
  };
}

/** Whatever wears `--lean` in here tips a little with the speed of the page, and comes upright as it stops. */
export function useLean(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    leaning.add(el);
    return () => { leaning.delete(el); };
  });
}

/**
 * A spread, words to either side of a book: they come together as it is scrolled up to, stand
 * still while it is read, and part again as it leaves. The book drifts at a pace of its own.
 */
export function usePart(wrap: RefObject<HTMLElement | null>, spread: RefObject<HTMLElement | null>) {
  const still = useStill();
  useScrub(wrap, ["start end", "end start"], (p) => {
    const [a, book, b] = [...(spread.current?.children ?? [])] as HTMLElement[];
    if (!book || !b) return;
    const q = still ? 0 : (p - 0.5) * 2, beside = window.innerWidth > 1100 || (window.innerWidth >= 1024 && window.innerWidth >= window.innerHeight);
    const far = beside ? smoother(0.2, 1, Math.abs(q)) : 0, x = far * window.innerWidth * 0.16;
    for (const [el, way] of [[a, -1], [b, 1]] as const) {
      put(el, "translate", x ? `${(way * x).toFixed(1)}px` : "none");
      put(el, "opacity", (1 - smoother(0.1, 0.8, far)).toFixed(3));
    }
    put(book, "translate", q ? `0 ${(q * Math.min(56, winPx() * 0.06)).toFixed(1)}px` : "none");
    put(book, "scale", (1 - far * 0.07).toFixed(4));
  });
}

/** A headline whose lines rise into place one after another, each from behind its own edge. */
export function Lines({ lines, as: Tag = "h2", className = "display", mute }: { lines: string[]; as?: "h1" | "h2" | "p"; className?: string; mute?: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -14% 0px" });
  return (
    <Tag ref={ref} className={`lines ${className}`} data-seen={seen || undefined} aria-hidden={mute}>
      {lines.map((l, i) => <span key={i} className="line"><span style={{ "--i": i } as CSSProperties}>{l} </span></span>)}
    </Tag>
  );
}

/** A long passage that lights up word by word at the pace it is scrolled. */
export function Passage({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null), words = text.split(" ");
  useScrub(ref, ["start 0.8", "end 0.5"], (p) => ref.current?.style.setProperty("--p", p.toFixed(4)));
  return (
    <p ref={ref} className="passage" style={{ "--n": words.length } as CSSProperties}>
      {words.map((w, i) => <span key={i} style={{ "--i": i } as CSSProperties}>{w} </span>)}
    </p>
  );
}

/** Figures that roll to their new value, one column to a digit. Set in the title face. The words between them stay whole. */
export function Roll({ text }: { text: string }) {
  const { lang } = useLang();
  const [, again] = useReducer((n: number) => n + 1, 0);
  useEffect(() => onFonts(again), []); // a figure is as wide as the typeface makes it
  return (
    <span className="roll">
      <span className="sr-only">{digits(text, lang)}</span>
      <span aria-hidden>
        {(text.match(/\d|\D+/g) ?? []).map((c, i) => (/\d/.test(c)
          ? <span key={i} className="roll-place" style={{ width: `${widthOf(digits(c, lang), lang)}em` }}><span style={{ "--d": +c } as CSSProperties}>{[..."0123456789"].map((d) => <span key={d}>{digits(d, lang)}</span>)}</span></span>
          : <span key={i} className="whitespace-pre">{c}</span>))}
      </span>
    </span>
  );
}
