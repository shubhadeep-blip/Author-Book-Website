import { useState, type ReactNode } from "react";
import { SET, SITE, bookBySlug, priceFor } from "../site.config";
import type { CartItem } from "../App";
import { useLang } from "../i18n";
import Modal from "../components/Modal";
import { Cover, Price } from "../components/Paper";

/** The books lie in a pile in front of the word; what they are and what they cost comes below. */
export default function Cart({ items, onQty, onRemove, onBook, onBack }: {
  items: CartItem[];
  onQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onBook: (slug: string) => void;
  onBack: () => void;
}) {
  const { L, pick, num, money } = useLang();
  const [checkout, setCheckout] = useState(false);

  const subtotal = items.reduce((a, i) => a + priceFor(bookBySlug(i.slug), i.format) * i.qty, 0);
  const missing = SET.slugs.filter((slug) => !items.some((i) => i.slug === slug));
  const complete = missing.length === 0;
  // 10% off one copy of each book in the set, the cheapest chosen
  const off = complete
    ? Math.round(0.1 * SET.slugs.reduce((a, slug) => a + Math.min(...items.filter((i) => i.slug === slug).map((i) => priceFor(bookBySlug(slug), i.format))), 0))
    : 0;
  const goods = subtotal - off;
  const delivery = goods >= SITE.freeFrom ? 0 : SITE.delivery;

  const line = (k: string, v: ReactNode) => <div className="cart-line"><dt>{k}</dt><dd>{v}</dd></div>;

  return (
    <main className="cart view" data-empty={!items.length || undefined}>
      <h1 className="sr-only">{L("Cart", "কার্ট")}</h1>
      {items.length === 0 ? (
        <div className="cart-none" data-block>
          <p className="lead">{L("Nothing here yet.", "এখানে এখনও কিছু নেই।")}</p>
          <button className="pill pill-ink" onClick={onBack}>{L("Back to the books", "বইয়ের কাছে ফিরুন")}</button>
        </div>
      ) : (
        <div className="cart-list" data-block>
          <ul>
            {items.map((i) => {
              const b = bookBySlug(i.slug), name = pick(b.title);
              return (
                <li key={i.key} className="cart-row">
                  <button className="link" onClick={() => onBook(b.slug)} aria-label={name}><Cover book={b} /></button>
                  <div>
                    <p className="title-3">{name}</p>
                    <p className="label">{i.format === "signed" ? L("Signed by him", "ওঁর সই করা") : L("Printed copy", "ছাপা বই")}</p>
                    {i.inscription && <p className="reading cart-words">{i.inscription}</p>}
                    <button className="link-u label min-h-11 min-w-11 text-left" onClick={() => onRemove(i.key)} aria-label={L(`Remove ${name}`, `${name} সরান`)}>{L("Remove", "সরান")}</button>
                  </div>
                  <div className="cart-count">
                    <button className="round" onClick={() => onQty(i.key, -1)} aria-label={L(`One fewer: ${name}`, `একটা কমান: ${name}`)}>−</button>
                    <span aria-live="polite">{num(i.qty)}</span>
                    <button className="round" onClick={() => onQty(i.key, 1)} aria-label={L(`One more: ${name}`, `আরও একটা: ${name}`)}>+</button>
                  </div>
                  <Price of={priceFor(b, i.format) * i.qty} />
                </li>
              );
            })}
          </ul>

          {(complete || missing.length === 1) && (
            <p className="hook cart-set">
              {complete
                ? L(`${SET.name.en} is complete: it comes in a slipcase, with 10% off the set.`, `‘${SET.name.bn}’ সম্পূর্ণ: একটা বাক্সে আসবে, সেটের উপর ${num(10)}% ছাড়।`)
                : <>{L("One more completes ", "আর একটা হলেই সম্পূর্ণ ")}{L(SET.name.en, `‘${SET.name.bn}’`)}: <button className="link-u min-h-11" onClick={() => onBook(missing[0])}>{pick(bookBySlug(missing[0]).title)}</button></>}
            </p>
          )}

          <dl className="cart-sum">
            {line(L("Books", "বই"), <Price of={subtotal} size="s" />)}
            {off > 0 && line(L(`${SET.name.en}, 10% off`, `${SET.name.bn}, ${num(10)}% ছাড়`), <Price of={off} size="s" minus />)}
            {line(
              delivery ? L(`Delivery in India, free from ${money(SITE.freeFrom)}`, `ভারতের মধ্যে ডেলিভারি, ${money(SITE.freeFrom)} থেকে বিনামূল্যে`) : L("Delivery in India", "ভারতের মধ্যে ডেলিভারি"),
              delivery ? <Price of={delivery} size="s" /> : L("Free", "বিনামূল্যে")
            )}
          </dl>

          {/* always in view, however many books there are */}
          <div className="cart-pay">
            <p><span className="label">{L("Total", "মোট")}</span> <Price of={goods + delivery} size="l" /></p>
            <button className="pill pill-ink" onClick={() => setCheckout(true)}>{L("Go to checkout", "কেনাকাটা শেষ করুন")}</button>
          </div>
        </div>
      )}

      {checkout && (
        <Modal label={L("Checkout", "চেকআউট")} onClose={() => setCheckout(false)} className="max-w-[520px] p-8 text-center sm:p-12">
          <p className="title-1">{L("This is where it would ask for an address.", "এখানে ঠিকানা চাওয়া হত।")}</p>
          <p className="mt-5">{L("It’s a concept, so it takes no payment and posts no books. Your cart stays on this device.", "এটা একটা খসড়া, তাই টাকা নেওয়া হচ্ছে না, বইও যাচ্ছে না। কার্ট আপনার ডিভাইসেই থাকল।")}</p>
          <button className="pill mt-8" onClick={() => setCheckout(false)}>{L("Back to the cart", "কার্টে ফিরুন")}</button>
        </Modal>
      )}
    </main>
  );
}
