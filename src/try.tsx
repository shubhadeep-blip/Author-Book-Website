// ─── Versions kept to choose between ────────────────────────────────────────
// The footer exists in several versions. `SHOWN` in site.config.ts says which one visitors
// see. `?try` in the address shows buttons to switch between them, and `?footer=5` shows one without
// the buttons; neither changes what anybody else sees.
import { useSyncExternalStore } from "react";
import { SHOWN } from "./site.config";

export const TRY = {
  footer: ["Lamp", "Postcard", "Last page", "Line of the day", "Big name, as it was"],
} as const;
type Part = keyof typeof TRY;

const asked = new URLSearchParams(window.location.search);
const now: Record<Part, number> = { footer: Number(asked.get("footer")) || SHOWN.footer };
const heard = new Set<() => void>();
const hear = (on: () => void) => { heard.add(on); return () => { heard.delete(on); }; };

export const useVersion = (part: Part) => useSyncExternalStore(hear, () => now[part]);

export function Try() {
  const at = { footer: useVersion("footer") };
  if (!asked.has("try")) return null;
  const show = (part: Part, v: number) => {
    now[part] = v;
    heard.forEach((on) => on());
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(part)?.scrollIntoView()));
  };
  return (
    <div className="try" lang="en">
      {(Object.keys(TRY) as Part[]).map((part) => (
        <span key={part}>Footer{TRY[part].map((name, i) => <button key={name} title={name} aria-pressed={at[part] === i + 1} onClick={() => show(part, i + 1)}>{i + 1}</button>)}</span>
      ))}
    </div>
  );
}
