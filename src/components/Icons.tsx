import { useId } from "react";
import type { Light } from "../clock";

/**
 * A table lamp with a string: lit at night, off by day. Every new `pull` plays the string being
 * drawn and let go; the bulb follows `light`, flickering as it catches and fading as it cools.
 */
export function LampIcon({ light, pull = 0 }: { light: Light; pull?: number }) {
  const id = useId();
  return (
    <svg className="lamp-icon" data-lit={light === "night" || undefined} data-pulled={pull > 0 || undefined} viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <defs>
        <radialGradient id={`${id}g`}><stop offset="0" stopColor="#ffdb9e" stopOpacity="0.75" /><stop offset="0.45" stopColor="#ffcf87" stopOpacity="0.24" /><stop offset="1" stopColor="#ffc877" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffdb9e" stopOpacity="0.7" /><stop offset="1" stopColor="#ffdb9e" stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}s`}><rect x="8" y="12.6" width="22" height="22" /></clipPath>
      </defs>
      <g className="lamp-lit" stroke="none">
        <circle cx="14" cy="12" r="19" fill={`url(#${id}g)`} />
        <path d="M5.4 12.6 L-0.5 26 H28.5 L22.6 12.6 Z" fill={`url(#${id}c)`} />
      </g>
      <g key={`b${pull}`} className="lamp-body">
        <path d="M9.6 3.4 H18.4 L22.6 12.6 H5.4 Z" />
        <path className="lamp-shade" d="M9.6 3.4 H18.4 L22.6 12.6 H5.4 Z" fill="currentColor" />
        <path d="M14 12.6 V24.4 M9.2 24.4 H18.8" />
      </g>
      <g clipPath={`url(#${id}s)`}>
        <g key={`s${pull}`} className="lamp-string">
          <g className="lamp-draw"><path d="M19 6 V18.2" strokeWidth="1.1" /><circle cx="19" cy="19.4" r="1.5" fill="currentColor" stroke="none" /></g>
        </g>
      </g>
    </svg>
  );
}

/** Opens what is under it, and turns over when it is open. */
export function Chevron() {
  return <svg className="chevron" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 6.2 L8 10.2 L12 6.2" /></svg>;
}

export function Arrow({ dir }: { dir: "left" | "right" | "up" }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={dir === "left" ? "M16 10 H4 M9 5 L4 10 L9 15" : dir === "up" ? "M10 16 V4 M5 9 L10 4 L15 9" : "M4 10 H16 M11 5 L16 10 L11 15"} />
    </svg>
  );
}

/** On to what comes after this. */
export function Skip() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 2.5 V11 M4.2 7.4 L8 11.2 L11.8 7.4 M4 14 H12" />
    </svg>
  );
}

/** A loudspeaker: its sound comes out of it when it is on, and a line crosses it when it is off. */
export function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg className="sound-icon" data-on={on || undefined} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path className="sound-cone" d="M2.6 7.6 H5.4 L9.6 4 V16 L5.4 12.4 H2.6 Z" />
      <path className="sound-wave" pathLength={1} d="M12.4 7.6 A3.6 3.6 0 0 1 12.4 12.4" />
      <path className="sound-wave" pathLength={1} d="M14.7 5.2 A7 7 0 0 1 14.7 14.8" />
      <path className="sound-off" pathLength={1} d="M12.8 8 L16.8 12" />
      <path className="sound-off" pathLength={1} d="M16.8 8 L12.8 12" />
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
