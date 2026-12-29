import { useEffect, useRef, useState } from "react";
import { BOOKS, bookBySlug, priceFor } from "../site.config";
import { dropPlace, erase, leave, useAccount, type Account as Reader, type PastOrder } from "../account";
import { useLang } from "../i18n";
import { sound } from "../audio";
import { billOf } from "../bill";
import Sums from "../components/Bill";
import Door from "../components/Door";
import ReaderCard, { dayOf } from "../components/ReaderCard";
import { Cover, Price } from "../components/Paper";
import { useStill } from "../components/Reveal";
import { Arrow, Chevron } from "../components/Icons";

/** The way in and, once in, what a reader comes back for: their orders, the page they stopped at, and the address they don't have to type again. */
export default function Account({ bookmarks, onOpenBook, onBooks, onIn }: {
  bookmarks: Record<string, number>; // how far they have read in the first pages of a book
  onOpenBook: (slug: string) => void;
  onBooks: () => void;
  onIn: () => void;
}) {
  const me = useAccount();
  const [draft, setDraft] = useState({ email: "", name: "" });
  return me ? <Inside me={me} bookmarks={bookmarks} onOpenBook={onOpenBook} onBooks={onBooks} /> : (
    <main className="view account" data-out data-block>
      <Door page onIn={onIn} onDraft={setDraft} />
      <div className="account-side"><ReaderCard {...draft} /></div>
    </main>
  );
}

function Inside({ me, bookmarks, onOpenBook, onBooks }: { me: Reader; bookmarks: Record<string, number>; onOpenBook: (slug: string) => void; onBooks: () => void }) {
  const { L, pick, num } = useLang();
  const still = useStill();
  const [sure, setSure] = useState(false); // about deleting it all
  const head = useRef<HTMLDivElement>(null), keep = useRef<HTMLButtonElement>(null), erasing = useRef<HTMLButtonElement>(null);
  useEffect(() => head.current?.focus({ preventScroll: true }), []); // so that it is read out
  useEffect(() => sound.stamp(still ? 0.1 : 0.62), []); // eslint-disable-line react-hooks/exhaustive-deps -- when the date comes down on the card: `.ticket-stamp`
  const reading = BOOKS.filter((b) => bookmarks[b.slug] > 1);
  const card = <ReaderCard name={me.name} email={me.email} since={me.since} />;
  const { place } = me;
  return (
    <main className="view account" data-block>
      <div className="account-main">
        <div ref={head} tabIndex={-1} className="account-head">
          <h1 className="title-1">{L(`Hello, ${me.name.split(/\s+/)[0]}.`, `নমস্কার, ${me.name.split(/\s+/)[0]}।`)}</h1>
          <p className="label quiet-note"><span className="door-email">{me.email}</span> <button className="link-u" onClick={leave}>{L("Log out", "লগ আউট")}</button></p>
        </div>
        <div className="account-card">{card}</div>

        <section aria-labelledby="my-orders">
          <h2 id="my-orders" className="title-2">{L("Your orders", "আপনার অর্ডার")}</h2>
          {me.orders.length ? me.orders.map((o) => <Past key={o.id} order={o} />) : (
            <p className="account-none">{L("Nothing yet.", "এখনও কিছু নেই।")} <button className="link-u" onClick={onBooks}>{L("See the books", "বই দেখুন")}</button></p>
          )}
        </section>

        {reading.length > 0 && (
          <section aria-labelledby="my-pages">
            <h2 id="my-pages" className="title-2">{L("Carry on reading", "যেখানে থেমেছিলেন")}</h2>
            {reading.map((b) => (
              <button key={b.slug} className="past-row resume" onClick={() => onOpenBook(b.slug)}>
                <span className="order-pile"><Cover book={b} /></span>
                <span className="past-what"><span className="entry-name">{pick(b.title)}</span><span className="label">{L(`You stopped at page ${bookmarks[b.slug]}`, `${num(bookmarks[b.slug])} নম্বর পাতায় থেমেছিলেন`)}</span></span>
                <Arrow dir="right" />
              </button>
            ))}
          </section>
        )}

        <section aria-labelledby="my-place">
          <h2 id="my-place" className="title-2">{L("Delivery address", "ডেলিভারির ঠিকানা")}</h2>
          {place ? (
            <div className="account-place">
              <address>{place.name}<br />{place.address}<br />{place.city} {num(place.pin)}, {place.state}<br />+91 {place.phone}</address>
              <button className="link-u label" onClick={dropPlace}>{L("Remove", "সরান")}</button>
            </div>
          ) : <p className="account-none">{L("Your next order fills this in, so you type it only once.", "পরের অর্ডার থেকেই ঠিকানা এখানে থাকবে, বারবার লিখতে হবে না।")}</p>}
        </section>

        <div className="account-end label">
          <p>{L("This is a concept: nothing is sent, and this account is gone when you close or reload the page.", "এটা একটা খসড়া: কিছুই পাঠানো হয় না, আর পাতাটা বন্ধ বা রিলোড করলেই এই অ্যাকাউন্ট মুছে যায়।")}</p>
          {sure ? (
            <p role="group" aria-label={L("Delete my account", "অ্যাকাউন্ট মুছুন")}>
              {L("Delete your orders and address too?", "অর্ডার আর ঠিকানাও মুছে যাবে। মুছবেন?")}
              <button ref={keep} className="link-u" onClick={() => { setSure(false); requestAnimationFrame(() => erasing.current?.focus()); }}>{L("Keep it", "থাক")}</button>
              <button className="link-u" onClick={erase}>{L("Delete it all", "সব মুছুন")}</button>
            </p>
          ) : <button ref={erasing} className="link-u" onClick={() => { setSure(true); requestAnimationFrame(() => keep.current?.focus()); }}>{L("Delete my account", "অ্যাকাউন্ট মুছুন")}</button>}
        </div>
      </div>
      <aside className="account-side">{card}</aside>
    </main>
  );
}

/** One order: what, when, how far it has come and what it cost. Opened, every book in it. */
function Past({ order }: { order: PastOrder }) {
  const { lang, L, pick, num } = useLang();
  const slugs = [...new Set(order.items.map((i) => i.slug))], n = order.items.reduce((a, i) => a + i.qty, 0);
  const first = pick(bookBySlug(slugs[0]).title), bill = billOf(order.items);
  const state = order.arrived ? L("Delivered", "পৌঁছে গেছে") : order.items.some((i) => i.format === "signed") ? L("Waiting to be signed", "সইয়ের অপেক্ষায়") : L("Being packed", "প্যাক হচ্ছে");
  return (
    <details className="past">
      <summary className="past-row">
        <span className="order-pile" aria-hidden>{slugs.slice(0, 3).map((slug) => <Cover key={slug} book={bookBySlug(slug)} />)}</span>
        <span className="past-what">
          <span className="entry-name">{n === 1 ? first : L(`${first} and ${n - 1} more`, `${first}, সঙ্গে আরও ${num(n - 1)}টি`)}</span>
          <span className="label">{dayOf(order.at, lang)}</span>
        </span>
        <span className="past-state" data-arrived={order.arrived || undefined}>{state}</span>
        <Price of={order.total} />
        <Chevron />
      </summary>
      <ul className="order-list">
        {order.items.map((i) => {
          const b = bookBySlug(i.slug);
          return (
            <li key={i.key}>
              <Cover book={b} />
              <div>
                <p className="entry-name">{pick(b.title)}</p>
                {i.format === "signed" && <p className="label">{L("Signed by Sayak", "সায়কের সই করা")}</p>}
                {i.qty > 1 && <p className="label">{L(`${i.qty} copies`, `${num(i.qty)} কপি`)}</p>}
              </div>
              <Price of={priceFor(b, i.format) * i.qty} size="s" />
            </li>
          );
        })}
      </ul>
      <Sums bill={bill} fee={order.total - bill.total} brief />
    </details>
  );
}
