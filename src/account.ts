// ─── A reader's account ─────────────────────────────────────────────────────
// A concept, like the checkout: it lives in the memory of the open page and nowhere else. Nothing is sent, nothing is
// written to the visitor's device, and closing or reloading the page forgets it all. Don't "improve" that by storing it:
// the demo keeps no personal details (docs/HANDOVER.md, section 4).
//
// When the shop is real, a login service takes the place of the functions in this file. The rest of the site only asks
// who is logged in, and does not know where the answer comes from.
import { useSyncExternalStore } from "react";
import type { CartItem } from "./App";
import { billOf } from "./bill";
import type { Bi } from "./i18n";

/** Where the parcels go. */
export interface Place { name: string; phone: string; address: string; pin: string; city: string; state: string }
export interface PastOrder { id: number; at: number; items: CartItem[]; total: number; arrived: boolean }
export interface Account { email: string; name: string; since: number; place: Place | null; orders: PastOrder[] }

/** The made-up reader who is typed in by "Fill in an example", here and at the checkout. An account of theirs is there already. */
export const EXAMPLE = {
  email: "reader@example.com", phone: "90000 00000", pin: "700019",
  name: { en: "Riya Sen", bn: "রিয়া সেন" } as Bi,
  address: { en: "12 Example Lane, Ballygunge", bn: "১২ উদাহরণ লেন, বালিগঞ্জ" } as Bi,
  city: { en: "Kolkata", bn: "কলকাতা" } as Bi, state: { en: "West Bengal", bn: "পশ্চিমবঙ্গ" } as Bi,
};

const DAY = 86_400_000;
let count = 0;
const order = (at: number, items: CartItem[], total: number, arrived = false): PastOrder => ({ id: ++count, at, items, total, arrived });
const line = (slug: string, format: CartItem["format"] = "print"): CartItem => ({ key: `${slug}|${format}|`, slug, format, qty: 1 });
const example = (lang: keyof Bi): Account => {
  const now = Date.now(), bought = [[line("ghumghat"), line("sayaknama")], [line("kuashar-phool", "signed")]];
  return {
    email: EXAMPLE.email, name: EXAMPLE.name[lang], since: now - 71 * DAY,
    place: { name: EXAMPLE.name[lang], phone: EXAMPLE.phone, address: EXAMPLE.address[lang], pin: EXAMPLE.pin, city: EXAMPLE.city[lang], state: EXAMPLE.state[lang] },
    orders: bought.map((items, i) => order(now - [16, 71][i] * DAY, items, billOf(items).total, true)),
  };
};

const known = new Map<string, Account>();
let me: Account | null = null;
const ears = new Set<() => void>();
const key = (email: string) => email.trim().toLowerCase();
const set = (a: Account | null) => {
  if (a) known.set(key(a.email), a);
  me = a;
  ears.forEach((hear) => hear());
};
/** Who is logged in, if anyone. */
export const useAccount = () => useSyncExternalStore((hear) => { ears.add(hear); return () => ears.delete(hear); }, () => me);

/** Six figures. A real service sends them by email and tells the page nothing; here they are shown, since nothing is sent. */
export function newCode(): string {
  const [n] = crypto.getRandomValues(new Uint32Array(1));
  return String(100_000 + (n % 900_000));
}
/** Logs a reader in who has an account already. False if this is somebody new, whose name has to be asked for. */
export function enter(email: string, lang: keyof Bi): boolean {
  const k = key(email), old = known.get(k) ?? (k === EXAMPLE.email ? example(lang) : null);
  if (old) set(old);
  return !!old;
}
export const join = (email: string, name: string) => set({ email: email.trim(), name: name.trim(), since: Date.now(), place: null, orders: [] });
export const leave = () => set(null);
/** The order goes on the list, and where it went is remembered for the next one. */
export function keepOrder(items: CartItem[], total: number, place: Place) {
  if (me) set({ ...me, place, orders: [order(Date.now(), items, total), ...me.orders] });
}
export const dropPlace = () => { if (me) set({ ...me, place: null }); };
/** Everything about this reader is gone, and the address is as good as new. */
export function erase() {
  if (me) known.delete(key(me.email));
  set(null);
}
