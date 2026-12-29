// ─── Versions kept to choose between ────────────────────────────────────────
// The genres and the footer exist in several versions. `SHOWN` in site.config.ts says which ones visitors
// see. `?try` in the address shows buttons to switch between them, and `?rooms=2` or `?footer=5` shows one
// without the buttons; neither changes what anybody else sees. The openings are kept in index.html, with a
// `SHOWN` of their own, since they are there before this code is: `?load=2`.
import { useSyncExternalStore } from "react";
import { SHOWN } from "./site.config";

export const TRY = {
  rooms: ["Contents page", "Magazine", "Catalogue", "As it was"],
  footer: ["Lamp", "Postcard", "Last page", "Line of the day", "Big name, as it was"],
} as const;
type Part = keyof typeof TRY;
/** What is seen while the books are got ready. Another one is seen by coming in again. */
const OPENINGS = ["Lamp", "Shelf", "Cover", "Clock"];

const asked = new URLSearchParams(window.location.search);
const wanted = (part: Part) => Number(asked.get(part)) || SHOWN[part];
const now: Record<Part, number> = { rooms: wanted("rooms"), footer: wanted("footer") };
const NAME: Record<Part, string> = { rooms: "Genres", footer: "Footer" };
const heard = new Set<() => void>();
const hear = (on: () => void) => { heard.add(on); return () => { heard.delete(on); }; };

export const useVersion = (part: Part) => useSyncExternalStore(hear, () => now[part]);

export function Try() {
  const at = { rooms: useVersion("rooms"), footer: useVersion("footer") };
  if (!asked.has("try")) return null;
  const show = (part: Part, v: number) => {
    now[part] = v;
    heard.forEach((on) => on());
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(part)?.scrollIntoView()));
  };
  return (
    <div className="try" lang="en">
      <span>Preloader{OPENINGS.map((name, i) => <button key={name} data-word="" aria-pressed={document.documentElement.dataset.opened === String(i + 1)} onClick={() => window.location.assign(`${window.location.pathname}?try&load=${i + 1}`)}>{name}</button>)}</span>
      {(Object.keys(TRY) as Part[]).map((part) => (
        <span key={part}>{NAME[part]}{TRY[part].map((name, i) => <button key={name} title={name} aria-pressed={at[part] === i + 1} onClick={() => show(part, i + 1)}>{i + 1}</button>)}</span>
      ))}
    </div>
  );
}
