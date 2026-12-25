import { useState, type ReactNode } from "react";
import { SET, SITE, bookBySlug, priceFor } from "../site.config";
import type { CartItem } from "../App";
import { useLang } from "../i18n";
import Modal from "../components/Modal";
import { Arrow } from "../components/Icons";
import { Cover, Price } from "../components/Paper";
import Lettering from "../components/Lettering";

export default function Cart({ items, onQty, onRemove, onBook, onBack }: {
  items: CartItem[];
  onQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onBook: (slug: string) => void;
  onBack: () => void;
}) {
  const { lang, L, pick, num, money } = useLang();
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

  const line = (k: string, v: ReactNode, strong = false) => (
    <div className={`flex items-baseline justify-between gap-4 py-1.5 ${strong ? "lead mt-3" : ""}`}><dt>{k}</dt><dd>{v}</dd></div>
  );

  return (
    <main className="beside view pb-32" data-mode="cart" data-block>
      <div className="veil" />
      <div className="relative z-10 lg:sticky lg:top-0 lg:h-[116px] lg:pt-[60px]">
        <button className="link bar flex min-h-11 items-center gap-2" onClick={onBack}><Arrow dir="left" />{L("Back", "ফিরুন")}</button>
      </div>
      <Lettering as="h1" lang={lang} tall={0.24} text={L("Cart", "কার্ট")} />

      {items.length === 0 ? (
        <>
          <p className="mt-5">{L("Nothing here yet.", "এখানে এখনও কিছু নেই।")}</p>
          <button className="pill mt-8" onClick={onBack}>{L("Back to the books", "বইয়ের কাছে ফিরুন")}</button>
        </>
      ) : (
        <>
          <ul className="mt-8">
            {items.map((i) => {
              const b = bookBySlug(i.slug), name = pick(b.title);
              return (
                <li key={i.key} className="grid grid-cols-[72px_1fr] gap-5 py-4">
                  <Cover book={b} className="h-[106px] w-[72px]" />
                  <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <button lang="bn" className="title-2 link text-left" onClick={() => onBook(b.slug)}>{b.title.bn}</button>
                    <Price of={priceFor(b, i.format) * i.qty} />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <span>{i.format === "signed" ? L("Signed by him", "ওঁর সই করা") : L("Printed copy", "ছাপা বই")}</span>
                    <span className="flex items-center gap-2">
                      <button className="round" onClick={() => onQty(i.key, -1)} aria-label={L(`One fewer: ${name}`, `একটা কমান: ${name}`)}>−</button>
                      <span className="min-w-[20px] text-center" aria-live="polite">{num(i.qty)}</span>
                      <button className="round" onClick={() => onQty(i.key, 1)} aria-label={L(`One more: ${name}`, `আরও একটা: ${name}`)}>+</button>
                      <button className="link-u ml-2 min-h-11" onClick={() => onRemove(i.key)} aria-label={L(`Remove ${name}`, `${name} সরান`)}>{L("Remove", "সরান")}</button>
                    </span>
                  </div>
                  {i.inscription && <p className="reading mt-3 whitespace-pre-line">{i.inscription}</p>}
                  </div>
                </li>
              );
            })}
          </ul>

          {(complete || missing.length === 1) && (
            <p className="lead mt-6">
              {complete
                ? L(`${SET.name.en} is complete: it comes in a slipcase, with 10% off the set.`, `‘${SET.name.bn}’ সম্পূর্ণ: একটা বাক্সে আসবে, সেটের উপর ${num(10)}% ছাড়।`)
                : <>{L("One more completes ", "আর একটা হলেই সম্পূর্ণ ")}{L(SET.name.en, `‘${SET.name.bn}’`)}: <button lang="bn" className="link-u" onClick={() => onBook(missing[0])}>{bookBySlug(missing[0]).title.bn}</button></>}
            </p>
          )}

          <dl className="mt-10">
            {line(L("Books", "বই"), <Price of={subtotal} size="s" />)}
            {off > 0 && line(L(`${SET.name.en}, 10% off`, `${SET.name.bn}, ${num(10)}% ছাড়`), <Price of={off} size="s" minus />)}
            {line(L("Delivery in India", "ভারতের মধ্যে ডেলিভারি"), delivery ? <Price of={delivery} size="s" /> : L("Free", "বিনামূল্যে"))}
            {line(L("Total", "মোট"), <Price of={goods + delivery} size="l" />, true)}
          </dl>
          {delivery > 0 && <p className="label">{L(`Delivery is free from ${money(SITE.freeFrom)}.`, `${money(SITE.freeFrom)} থেকে ডেলিভারি বিনামূল্যে।`)}</p>}

          <button className="pill pill-ink mt-8 !min-h-[72px] w-full !text-[24px]" onClick={() => setCheckout(true)}>{L("Go to checkout", "কেনাকাটা শেষ করুন")}</button>
        </>
      )}

      {checkout && (
        <Modal label={L("Checkout", "চেকআউট")} onClose={() => setCheckout(false)} className="max-w-[500px] p-8 sm:p-10">
          <p className="title-2">{L("This is where it would ask for an address.", "এখানে ঠিকানা চাওয়া হত।")}</p>
          <p className="mt-5">{L("It’s a concept, so it takes no payment and posts no books. Your cart stays on this device.", "এটা একটা খসড়া, তাই টাকা নেওয়া হচ্ছে না, বইও যাচ্ছে না। কার্ট আপনার ডিভাইসেই থাকল।")}</p>
          <button className="pill mt-8" onClick={() => setCheckout(false)}>{L("Back to the cart", "কার্টে ফিরুন")}</button>
        </Modal>
      )}
    </main>
  );
}
