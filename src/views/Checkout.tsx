import { useEffect, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { SITE, bookBySlug, priceFor } from "../site.config";
import type { CartItem } from "../App";
import { billOf } from "../bill";
import { placeOfPin } from "../pin";
import { EXAMPLE, keepOrder, useAccount, type Account, type Place } from "../account";
import { useLang } from "../i18n";
import { sound } from "../audio";
import { isEmail } from "../components/Chrome";
import { Cover, Price } from "../components/Paper";
import { Lines } from "../components/Reveal";
import Sums from "../components/Bill";
import { Chevron, Cross } from "../components/Icons";
import Ask, { figures } from "../components/Ask";
import Door from "../components/Door";
import Modal from "../components/Modal";
import { UPI_APPS } from "../components/UpiApps";

/** What is kept of an order once it is placed: enough to say thank you. It is gone when the page is left. */
export interface Order { email: string; place: Place; items: CartItem[]; total: number }

const EMPTY = { email: "", phone: "", name: "", address: "", pin: "", city: "", state: "" };
type Key = keyof typeof EMPTY;
const KEYS = Object.keys(EMPTY) as Key[];
type Pay = "upi" | "card" | "bank" | "cash";

/** Ten figures, however it was typed: +91 in front, a 0 in front, spaces between. */
const mobile = (s: string) => figures(s).replace(/^(?:0|91)(?=\d{10}$)/, "");

/** What an account knows already. */
const knownOf = (a: Account): typeof EMPTY => ({ ...EMPTY, name: a.name, ...a.place, email: a.email });

/** The way in, over the page that asks for it, so that nothing typed there is lost. */
function DoorOver({ email, name, onIn, onClose }: { email?: string; name?: string; onIn: () => void; onClose: () => void }) {
  const { L } = useLang();
  return (
    <Modal label={L("Log in or sign up", "লগ ইন করুন বা অ্যাকাউন্ট খুলুন")} onClose={onClose} className="door-over max-w-[500px]">
      <button className="hit link" onClick={onClose} aria-label={L("Close", "বন্ধ করুন")}><Cross /></button>
      <Door email={email} name={name} onIn={onIn} />
    </Modal>
  );
}

/**
 * One page: how to reach you, where it goes, how you pay, with the order beside it the whole time.
 * Three strengths of words, and no more: what a part is about, what is typed or chosen, and everything else, quieter.
 * What will happen next is said once, beside the button, for the one way of paying that is chosen.
 * It is a concept. What is typed is checked here and then forgotten; no field asks for a card or an account.
 */
export default function Checkout({ items, ordered, onOrder, onBack, onAccount }: {
  items: CartItem[];
  ordered: Order | null;
  onOrder: (o: Order) => void;
  onBack: () => void;
  onAccount: () => void;
}) {
  const { lang, L, num, money } = useLang();
  const me = useAccount();
  const [door, setDoor] = useState(false);
  const [v, setV] = useState(() => (me ? knownOf(me) : EMPTY));
  const [seen, setSeen] = useState<Partial<Record<Key, true>>>({}); // the fields that have been left once
  const [pay, setPay] = useState<Pay>("upi");
  const [app, setApp] = useState<string | null>(null); // which UPI app; none chosen means any will do
  const [tried, setTried] = useState(false);
  const [justIn, setJustIn] = useState(false);
  useEffect(() => { // logged in from here: what the account knows goes where nothing has been typed yet
    if (!justIn || !me) return;
    const known = knownOf(me);
    setV((v) => Object.fromEntries(KEYS.map((k) => [k, v[k].trim() ? v[k] : known[k]])) as typeof EMPTY);
    setJustIn(false);
  }, [justIn, me]);
  const filled = useRef({ city: "", state: "" }); // what the PIN code filled in: only that may be filled in again
  const form = useRef<HTMLFormElement>(null);

  const bill = billOf(items);
  const noCash = items.some((i) => i.format === "signed") ? L("Not for signed copies.", "সই করা বইয়ের জন্য নয়।")
    : bill.total > SITE.cash.upTo ? L(`Only for orders up to ${money(SITE.cash.upTo)}.`, `শুধু ${money(SITE.cash.upTo)} পর্যন্ত অর্ডারে।`) : null;
  const how = pay === "cash" && noCash ? "upi" : pay;
  const fee = how === "cash" ? SITE.cash.fee : 0;

  const wrong: Record<Key, string | false> = {
    email: !v.email.trim() ? L("Enter your email address.", "ইমেল ঠিকানা দিন।") : !isEmail(v.email) && L("That email address looks incomplete.", "ইমেল ঠিকানাটা সম্পূর্ণ মনে হচ্ছে না।"),
    phone: !/^[6-9]\d{9}$/.test(mobile(v.phone)) && L("Enter a 10-digit mobile number.", "১০ সংখ্যার মোবাইল নম্বর দিন।"),
    name: !v.name.trim() && L("Enter the name for the parcel.", "পার্সেল কার নামে যাবে, লিখুন।"),
    address: v.address.trim().length < 5 && L("Enter the house, street and area.", "বাড়ি, রাস্তা আর এলাকা লিখুন।"),
    pin: !/^[1-8]\d{5}$/.test(figures(v.pin)) && L("Enter a 6-digit PIN code.", "৬ সংখ্যার পিন কোড দিন।"),
    city: !v.city.trim() && L("Enter the city or town.", "শহরের নাম লিখুন।"),
    state: !v.state.trim() && L("Enter the state.", "রাজ্যের নাম লিখুন।"),
  };
  const left = KEYS.filter((k) => wrong[k]).length;
  const chosen = UPI_APPS.find((a) => a.id === app)?.name;
  const next: Record<Pay, string> = {
    upi: L(`You’ll approve it in ${chosen ?? "your UPI app"}.`, `এরপর ${chosen ?? "আপনার UPI"} অ্যাপে অনুমতি দেবেন।`),
    card: L("You’ll enter the card on your bank’s own page.", "কার্ডের নম্বর ব্যাঙ্কের পাতায় দেবেন, এখানে নয়।"),
    bank: L("You’ll log in on your bank’s own page.", "আপনার ব্যাঙ্কের পাতায় লগ ইন করবেন।"),
    cash: L("You’ll pay the courier at the door.", "কুরিয়ারের হাতে দেবেন।"),
  };

  const type = (key: Key, value: string) => {
    const next = { ...v, [key]: value };
    if (key === "pin" && figures(value).length === 6) {
      const at = placeOfPin(figures(value));
      // a place we don't know empties what we filled in ourselves, and never what was typed
      for (const k of ["city", "state"] as const) if (!v[k].trim() || v[k] === filled.current[k]) next[k] = filled.current[k] = at[k]?.[lang] ?? "";
    }
    setV(next);
  };
  const example = () => {
    setV({
      email: me?.email ?? EXAMPLE.email, phone: EXAMPLE.phone, name: me?.name ?? EXAMPLE.name[lang],
      address: EXAMPLE.address[lang], pin: EXAMPLE.pin, city: EXAMPLE.city[lang], state: EXAMPLE.state[lang],
    });
    setTried(false);
    setSeen({});
    sound.written();
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    const first = KEYS.find((k) => wrong[k]);
    if (first) return form.current?.querySelector<HTMLInputElement>(`#at-${first}`)?.focus();
    const { email, ...place } = Object.fromEntries(KEYS.map((k) => [k, v[k].trim()])) as typeof EMPTY, total = bill.total + fee;
    if (me) keepOrder(items, total, place);
    sound.packed();
    onOrder({ email, place, items, total });
  };

  if (ordered) return <Thanks order={ordered} onBack={onBack} onAccount={onAccount} />;
  if (!items.length) return (
    <main className="view lost">
      <Lines as="h1" lines={[L("Your cart is empty.", "আপনার কার্ট এখন খালি।")]} />
      <button className="pill pill-ink" onClick={onBack}>{L("Back to the books", "বইয়ের কাছে ফিরুন")}</button>
    </main>
  );

  const ask = (key: Key, label: string, rest: Partial<ComponentProps<typeof Ask>> = {}) => (
    <Ask
      id={`at-${key}`} label={label} value={v[key]} onType={(s) => type(key, s)} bad={(tried || seen[key]) && wrong[key]}
      onBlur={() => { if (v[key].trim()) setSeen((s) => ({ ...s, [key]: true })); }} {...rest}
    />
  );
  /** `under`: a second line, only where there is something to know before choosing. `beside`: what stands at the far end of the row. */
  const way = (id: Pay, name: string, { under, beside, off = false }: { under?: string; beside?: ReactNode; off?: boolean } = {}) => (
    <div className="pay" data-on={how === id || undefined} data-off={off || undefined}>
      <label>
        <input type="radio" name="pay" value={id} checked={how === id} disabled={off} onChange={() => { sound.tick(); setPay(id); }} />
        <span><span className="pay-name">{name}</span>{under && <span className="label">{under}</span>}</span>
      </label>
      {beside}
    </div>
  );
  const total = <Price of={bill.total + fee} size="l" />; // the line above it already says what came off
  const order = (
    <>
      <ul className="order-list">
        {items.map((i) => {
          const b = bookBySlug(i.slug);
          return (
            <li key={i.key}>
              <Cover book={b} />
              <div>
                <p className="entry-name">{b.title[lang]}</p>
                {i.format === "signed" && <p className="label">{L("Signed by Sayak", "সায়কের সই করা")}</p>}
                {i.qty > 1 && <p className="label">{L(`${i.qty} copies`, `${num(i.qty)} কপি`)}</p>}
                {i.inscription && <p className="label order-words">{i.inscription}</p>}
              </div>
              <Price of={priceFor(b, i.format) * i.qty} size="s" />
            </li>
          );
        })}
      </ul>
      <Sums bill={bill} fee={fee} brief />
      <p className="order-total"><span>{L("Total", "মোট")}</span><span>{total}</span></p>
    </>
  );

  return (
    <main className="view checkout" data-block>
      <div className="checkout-main">
        <h1 className="title-1">{L("Checkout", "চেকআউট")}</h1>
        <p className="label quiet-note">
          {L("This is a concept: no money is taken, and nothing you type is sent or saved.", "এটা একটা খসড়া: টাকা নেওয়া হয় না, আর যা লিখবেন তা কোথাও পাঠানো বা রাখা হয় না।")}{" "}
          <button type="button" className="link-u" onClick={example}>{L("Fill in an example", "নমুনা দিয়ে ভরে দিন")}</button>
        </p>

        <details className="order-fold">
          <summary aria-label={L(`Your order: ${bill.books} ${bill.books === 1 ? "book" : "books"}`, `আপনার অর্ডার: ${num(bill.books)}টি বই`)}>
            <span className="order-pile" aria-hidden>{[...new Set(items.map((i) => i.slug))].slice(0, 3).map((slug) => <Cover key={slug} book={bookBySlug(slug)} />)}</span>
            <span className="order-count">{L(`${bill.books} ${bill.books === 1 ? "book" : "books"}`, `${num(bill.books)}টি বই`)}<Chevron /></span>
            <span>{total}</span>
          </summary>
          {order}
        </details>

        <form ref={form} onSubmit={submit} noValidate>
          <div className="checkout-contact">
            <fieldset>
              <legend className="title-2">{L("Contact", "যোগাযোগ")}</legend>
              {ask("email", L("Email, for the receipt", "ইমেল, রসিদের জন্য"), { type: "email", inputMode: "email" })}
              {ask("phone", L("Mobile number, for the courier", "মোবাইল নম্বর, কুরিয়ারের জন্য"), { type: "tel", inputMode: "tel", before: "+91" })}
            </fieldset>
            <p className="label checkout-known">
              {me ? L("From your account", "আপনার অ্যাকাউন্ট থেকে") : <>{L("Have an account?", "অ্যাকাউন্ট আছে?")} <button type="button" className="link-u" onClick={() => setDoor(true)}>{L("Log in", "লগ ইন")}</button></>}
            </p>
          </div>
          <fieldset>
            <legend className="title-2">{L("Delivery address", "কোথায় পাঠাব")}</legend>
            {ask("name", L("Full name", "পুরো নাম"), { className: "ask-wide" })}
            {ask("address", L("House, street and area", "বাড়ি, রাস্তা আর এলাকা"), { className: "ask-wide" })}
            <div className="ask-three">
              {ask("pin", L("PIN code", "পিন কোড"), { inputMode: "numeric", maxLength: 7 })}
              {ask("city", L("City or town", "শহর"))}
              {ask("state", L("State", "রাজ্য"))}
            </div>
          </fieldset>
          <fieldset className="pays">
            <legend className="title-2">{L("Payment", "কীভাবে টাকা দেবেন")}</legend>
            {way("upi", "UPI", {
              under: (how === "upi" && chosen) || L("Any app", "যেকোনো অ্যাপ"),
              beside: (
                <div className="upi" role="group" aria-label={L("Pay with a UPI app", "কোন UPI অ্যাপে দেবেন")}>
                  {UPI_APPS.map((a) => {
                    const on = how === "upi" && app === a.id;
                    return <button key={a.id} type="button" aria-pressed={on} aria-label={a.name} title={a.name} onClick={() => { sound.tick(); setPay("upi"); setApp(on ? null : a.id); }}>{a.mark}</button>;
                  })}
                </div>
              ),
            })}
            {way("card", L("Credit or debit card", "ক্রেডিট বা ডেবিট কার্ড"))}
            {way("bank", L("Net banking", "নেট ব্যাঙ্কিং"))}
            {way("cash", L("Cash on delivery", "ডেলিভারির সময় নগদ"), noCash ? { under: noCash, off: true } : { beside: <span className="label">+ {money(SITE.cash.fee)}</span> })}
          </fieldset>
          <div className="checkout-end">
            <button type="submit" className="pill pill-ink">{how === "cash" ? L("Place the order", "অর্ডার দিন") : L("Pay", "টাকা দিন")}<Price of={bill.total + fee} /></button>
            <div>
              <p role="alert" className="label ask-left">{tried && left > 0 && L(`${left} ${left === 1 ? "field needs" : "fields need"} another look.`, `আরও ${num(left)}টা ঘর দেখে নিন।`)}</p>
              {!(tried && left > 0) && <p className="label" aria-live="polite">{next[how]}</p>}
            </div>
          </div>
        </form>
      </div>
      <aside className="order" aria-label={L("Your order", "আপনার অর্ডার")}>
        <h2 className="title-2">{L("Your order", "আপনার অর্ডার")}</h2>
        {order}
      </aside>
      {door && (
        <DoorOver onClose={() => setDoor(false)} onIn={() => { setDoor(false); setJustIn(true); }} />
      )}
    </main>
  );
}

/** What would happen next, said as what it is: a rehearsal. */
function Thanks({ order, onBack, onAccount }: { order: Order; onBack: () => void; onAccount: () => void }) {
  const { lang, L, num } = useLang();
  const me = useAccount();
  const [door, setDoor] = useState(false);
  const head = useRef<HTMLDivElement>(null);
  useEffect(() => head.current?.focus({ preventScroll: true }), []); // so that it is read out
  const n = order.items.reduce((a, i) => a + i.qty, 0), signed = order.items.reduce((a, i) => a + (i.format === "signed" ? i.qty : 0), 0);
  const first = order.place.name.split(/\s+/)[0];
  return (
    <main className="view thanks" data-block>
      <div className="thanks-books" aria-hidden>{[...new Set(order.items.map((i) => i.slug))].slice(0, 5).map((slug) => <Cover key={slug} book={bookBySlug(slug)} />)}</div>
      <div ref={head} tabIndex={-1} className="thanks-head"><Lines as="h1" className="side-title" lines={[L(`Thank you, ${first}.`, `ধন্যবাদ, ${first}।`)]} /></div>
      <p className="lead">
        {L(
          `In the real shop, ${n === 1 ? "your book" : `your ${n} books`} would now be packed for ${order.place.city}, and the receipt sent to ${order.email}.`,
          `আসল দোকান হলে আপনার ${num(n)}টি বই এবার প্যাক হত, যেত ${order.place.city}, আর রসিদ যেত ${order.email} ঠিকানায়।`
        )}
        {signed > 0 && <> {L(`Sayak would sign ${signed === n ? (n === 1 ? "it" : "them") : `${signed} of them`} first, within seven days.`, `তার আগে সায়ক ${signed === n ? "" : `${num(signed)}টি `}বইয়ে সই করতেন, সাত দিনের মধ্যে।`)}</>}
      </p>
      <div className="thanks-ways">
        <button className="pill pill-ink" onClick={onBack}>{L("Back to the books", "বইয়ের কাছে ফিরুন")}</button>
        {me ? <button className="act" onClick={onAccount}>{L("See it in your account", "অ্যাকাউন্টে দেখুন")}</button>
          : <button className="act" onClick={() => setDoor(true)}>{L("Keep this order in an account", "অর্ডারটা অ্যাকাউন্টে রাখুন")}</button>}
      </div>
      {door && <DoorOver email={order.email} name={order.place.name} onClose={() => setDoor(false)} onIn={() => { keepOrder(order.items, order.total, order.place); setDoor(false); }} />}
      <p className="label" lang={lang}>{L("This is a concept: no money was taken, and nothing was sent or saved.", "এটা একটা খসড়া: টাকা নেওয়া হয়নি, কিছু পাঠানো বা রাখাও হয়নি।")}</p>
    </main>
  );
}
