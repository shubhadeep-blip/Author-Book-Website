import { MARK } from "../textures";
import type { Light } from "../clock";

export function Mark({ size = 20 }: { size?: number }) {
  return (
    <svg className="shrink-0" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
      {MARK.map((d, i) => <path key={d} d={d} stroke={i === 2 ? "var(--accent)" : undefined} />)}
    </svg>
  );
}

/** A table lamp: lit at night, off by day. */
export function LampIcon({ light }: { light: Light }) {
  return (
    <svg width="24" height="24" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9.5 4 H18.5 L23 13.5 H5 Z" fill={light === "night" ? "var(--accent)" : "none"} />
      <path d="M14 13.5 V24 M9 24 H19 M19 13.5 V18" />
    </svg>
  );
}

export function Arrow({ dir }: { dir: "left" | "right" }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={dir === "left" ? "M16 10 H4 M9 5 L4 10 L9 15" : "M4 10 H16 M11 5 L16 10 L11 15"} />
    </svg>
  );
}

export function Cross() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
      <path d="M4 4 L14 14 M14 4 L4 14" />
    </svg>
  );
}
