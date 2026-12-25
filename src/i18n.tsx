// ─── English and Bengali ────────────────────────────────────────────────────
// Both versions of a phrase sit side by side where it is used: L("Cart", "কার্ট").
// All Bengali here is a draft for the author's approval.
import { createContext, useContext } from "react";

export type Lang = "en" | "bn";
export interface Bi { en: string; bn: string }

const BN = "০১২৩৪৫৬৭৮৯";
export const digits = (s: string | number, lang: Lang) =>
  lang === "bn" ? String(s).replace(/\d/g, (d) => BN[+d]) : String(s);

export const LangContext = createContext<Lang>("en");

export function useLang() {
  const lang = useContext(LangContext);
  return {
    lang,
    L: (en: string, bn: string) => (lang === "bn" ? bn : en),
    pick: (b: Bi) => b[lang],
    num: (n: number | string) => digits(n, lang),
    money: (n: number) => "₹" + digits(Math.round(n).toLocaleString("en-IN"), lang),
  };
}

// ── finding a title however it is spelled ──
/** Folds common Latin spellings of Bengali onto one another: "Kuashar Ful" and "Kuashar Phool" become the same. */
const fold = (s: string) =>
  s.normalize("NFC").toLowerCase()
    .replace(/ph/g, "f").replace(/chh?/g, "c").replace(/sh/g, "s").replace(/([bdtkgj])h/g, "$1")
    .replace(/oo|ou/g, "u").replace(/ee/g, "i").replace(/w|v/g, "b").replace(/z/g, "j").replace(/y/g, "i")
    .replace(/[^a-z0-9\u0980-\u09ff]+/g, "")
    .replace(/(.)\1+/g, "$1");
const bones = (s: string) => fold(s).replace(/[aeiou]/g, "");

/** True when what was typed matches any of the spellings. */
export function matches(query: string, spellings: string[]) {
  const q = fold(query);
  if (!q) return !query.trim();
  if (q.length < 2) return spellings.some((s) => s.toLowerCase().startsWith(query.trim().toLowerCase()));
  const all = spellings.map(fold);
  if (all.some((s) => s.includes(q))) return true;
  // the vowels are what people spell differently
  const b = bones(query);
  return /[a-z]/.test(q) && b.length >= 3 && spellings.some((s) => bones(s).startsWith(b));
}
