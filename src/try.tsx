// ─── Temporary: versions to choose between ──────────────────────────────────
// Two parts of the page exist in several versions until one of each is chosen. Add `?try` to the
// address to switch between them on the page. Then delete this file and the versions not chosen.
import { useSyncExternalStore } from "react";

export const TRY = {
  years: ["Row that grows", "Strip", "Index", "As it was"],
  footer: ["Lamp", "Postcard", "Last page", "Line of the day"],
} as const;
type Part = keyof typeof TRY;

const asked = new URLSearchParams(window.location.search);
const now: Record<Part, number> = { years: Math.max(1, Number(asked.get("years")) || 1), footer: Math.max(1, Number(asked.get("footer")) || 1) };
const heard = new Set<() => void>();
const hear = (on: () => void) => { heard.add(on); return () => { heard.delete(on); }; };

export const useVersion = (part: Part) => useSyncExternalStore(hear, () => now[part]);

export function Try() {
  const years = useVersion("years"), footer = useVersion("footer"), at = { years, footer };
  if (!asked.has("try")) return null;
  const show = (part: Part, v: number) => {
    now[part] = v;
    heard.forEach((on) => on());
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(part)?.scrollIntoView()));
  };
  return (
    <div className="try" lang="en">
      {(Object.keys(TRY) as Part[]).map((part) => (
        <span key={part}>{part === "years" ? "Years" : "Footer"}{TRY[part].map((name, i) => <button key={name} title={name} aria-pressed={at[part] === i + 1} onClick={() => show(part, i + 1)}>{i + 1}</button>)}</span>
      ))}
    </div>
  );
}
