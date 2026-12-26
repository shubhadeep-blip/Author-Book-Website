// ─── Things that move as the page is read ───────────────────────────────────
// Bengali letters are joined, so words and lines move here, never single letters.
import { useEffect, useLayoutEffect, useReducer, useRef, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import { useInView, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { digits, useLang } from "../i18n";
import { LOW } from "../stageState";
import { onFonts, widthOf } from "./Lettering";

type Offset = NonNullable<Parameters<typeof useScroll>[0]>["offset"];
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

/** How far `ref` has been scrolled, 0 to 1, handed to `set` on every change. */
export function useScrub(ref: RefObject<HTMLElement | null>, offset: Offset, set: (p: number) => void) {
  const { scrollYProgress: p } = useScroll({ target: ref, offset });
  const run = useRef(set);
  run.current = set;
  useMotionValueEvent(p, "change", (v) => run.current(v));
  useLayoutEffect(() => { run.current(p.get()); }); // and again whenever what it moves has changed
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
