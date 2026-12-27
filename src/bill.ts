// ─── What an order costs ────────────────────────────────────────────────────
import type { CartItem } from "./App";
import { SET, SITE, bookBySlug, priceFor } from "./site.config";

/** Worked out in one place, so the cart and the checkout can never say two different things. */
export function billOf(items: CartItem[]) {
  const subtotal = items.reduce((a, i) => a + priceFor(bookBySlug(i.slug), i.format) * i.qty, 0);
  const missing = SET.slugs.filter((slug) => !items.some((i) => i.slug === slug)); // of the set
  const complete = missing.length === 0;
  // money off one copy of each book in the set, the cheapest chosen
  const off = complete
    ? Math.round(SET.off * SET.slugs.reduce((a, slug) => a + Math.min(...items.filter((i) => i.slug === slug).map((i) => priceFor(bookBySlug(slug), i.format))), 0))
    : 0;
  const delivery = subtotal >= SITE.freeFrom ? 0 : SITE.delivery; // money off never costs anybody their free delivery
  return { subtotal, missing, complete, off, delivery, before: subtotal + delivery, total: subtotal - off + delivery, books: items.reduce((a, i) => a + i.qty, 0) };
}
export type Bill = ReturnType<typeof billOf>;
