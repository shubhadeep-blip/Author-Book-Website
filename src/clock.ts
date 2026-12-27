// ─── The site's clock ───────────────────────────────────────────────────────
// Everything that happens at ten runs on Kolkata time, wherever the visitor is.
// For the pitch, the clock can be set to just before ten (Menu → For the meeting).
import { useEffect, useState } from "react";

const DAY = 864e5, HOUR = 36e5, IST = 5.5 * HOUR;
const KEY = "sa-clock";
export const OPENS = 22; // 10 PM
export const CLOSES = 5; // 5 AM

const read = (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string | null) => {
  try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch { /* storage unavailable */ }
};

let offset = Number(read(KEY)) || 0;
const ofDay = (t: number) => (((t + IST) % DAY) + DAY) % DAY;

/** Tonight's story is open. */
export const isOnAir = () => {
  const h = ofDay(Date.now() + offset) / HOUR;
  return h >= OPENS || h < CLOSES;
};
export const msToTen = () => (OPENS * HOUR - ofDay(Date.now() + offset) + DAY) % DAY;

export const msToFive = () => (CLOSES * HOUR - ofDay(Date.now() + offset) + DAY) % DAY;

/** The time in Kolkata, as "22:05". */
export const timeThere = () => {
  const t = ofDay(Date.now() + offset);
  return `${Math.floor(t / HOUR)}:${Math.floor((t % HOUR) / 6e4)}`;
};

/** The date in Kolkata; months count from 0. */
export const dateThere = () => {
  const d = new Date(Date.now() + offset + IST);
  return { day: d.getUTCDate(), month: d.getUTCMonth(), year: d.getUTCFullYear() };
};

export type Pretend = "real" | "nearly-ten" | "afternoon";
export function pretend(kind: Pretend) {
  const want = kind === "nearly-ten" ? OPENS * HOUR - 10_000 : 15 * HOUR;
  offset = kind === "real" ? 0 : want - ofDay(Date.now());
  write(KEY, offset ? String(offset) : null);
  setLampChoice(null); // the clock decides again
  window.dispatchEvent(new Event("sa-clock"));
}
/** It has only just turned ten, while the page was open. */
export const justTurnedTen = () => msToTen() > DAY - 3000;

/** Re-reads the clock every second; the component renders again only when `get` changes. */
export function useClock<T extends string | number | boolean>(get: () => T): T {
  const [v, set] = useState(get);
  useEffect(() => {
    const on = () => set(get());
    on();
    const t = setInterval(on, 1000);
    window.addEventListener("sa-clock", on);
    return () => { clearInterval(t); window.removeEventListener("sa-clock", on); };
    // `get` is always one of the functions above
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return v;
}

// ── the lamp switch: a choice made by hand, kept for this visit ──
const LAMP = "sa-light";
export type Light = "day" | "night";
export const lampChoice = (): Light | null => {
  const v = read(LAMP);
  return v === "day" || v === "night" ? v : null;
};
export const setLampChoice = (v: Light | null) => write(LAMP, v);

/** Read once, so the featured books never change while somebody is looking at them. */
export const LIGHT_ON_ARRIVAL: Light = lampChoice() ?? (isOnAir() ? "night" : "day");
