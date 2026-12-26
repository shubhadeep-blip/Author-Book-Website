import type { Light } from "../clock";

/** A table lamp: lit at night, off by day. */
export function LampIcon({ light }: { light: Light }) {
  return (
    <svg width="22" height="22" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9.5 4 H18.5 L23 13.5 H5 Z" fill={light === "night" ? "currentColor" : "none"} />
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

/** A loudspeaker, with its sound when it is on. */
export function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 7.6 H5.8 L10 4 V16 L5.8 12.4 H3 Z" />
      <path d={on ? "M12.8 7.6 A3.6 3.6 0 0 1 12.8 12.4 M15 5.2 A7 7 0 0 1 15 14.8" : "M13 8 L17 12 M17 8 L13 12"} />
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
