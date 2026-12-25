import { useEffect, useRef, useState } from "react";
import { BOOKS, FORMS, SITE, STORIES, bookBySlug, canSell, inRoom, priceFor, roomById, type Book, type Format } from "../site.config";
import { isStacked, type BookView } from "../stageState";
import { DECK } from "../motion";
import { useLang, type Bi } from "../i18n";
import { Arrow } from "../components/Icons";
import { Cover, Price, Ticket } from "../components/Paper";
import DedicationForm, { NO_DEDICATION, written, type Dedication } from "../components/DedicationForm";

const SHOP = { name: "Boighar", url: "https://boighar.in/product-tag/sayak-aman/" };
const BINDING: Record<Book["binding"], Bi> = { hardcover: { en: "Hardcover", bn: "হার্ডকভার" }, paperback: { en: "Paperback", bn: "পেপারব্যাক" } };

interface Actions {
  onBook: (slug: string) => void; // go to another book
  onAdd: (slug: string, f: Format, inscription?: string) => void;
  onRemoveOne: (slug: string, f: Format) => void;
  inCart: (slug: string, f: Format) => number;
  onOpenBook: (slug: string) => void;
  dedications: Record<string, Dedication>;
  onDedication: (slug: string, d: Dedication) => void;
}

/** The words beside the picture. On wide screens every book follows in one column. */
export default function Detail({
  current, order, onCurrent, onBack, ...actions
}: Actions & {
  current: string;
  order: string[];
  onCurrent: (slug: string) => void; // scrolled to another book
  onBack: () => void;
}) {
  const { L } = useLang();
  const [first] = useState(current);
  const [stacked, setStacked] = useState(isStacked);
  useEffect(() => {
    const on = () => setStacked(isStacked());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  const start = order.indexOf(first);
  const column = stacked ? [current] : [...order.slice(start), ...order.slice(0, start)];

  // the picture follows whichever book is being read
  const root = useRef<HTMLElement>(null);
  const now = useRef(current);
  now.current = current;
  const report = useRef(onCurrent);
  report.current = onCurrent;
  useEffect(() => {
    if (stacked) return;
    let raf = 0;
    const look = () => {
      raf = 0;
      let slug = now.current;
      root.current?.querySelectorAll<HTMLElement>("[data-book]").forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.45) slug = el.dataset.book!;
      });
      if (slug !== now.current) report.current(slug);
    };
    const on = () => { raf ||= requestAnimationFrame(look); };
    window.addEventListener("scroll", on, { passive: true });
    return () => { window.removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, [stacked]);

  return (
    <main ref={root} className="beside view pb-28 lg:pb-[30svh]" data-mode="detail" data-block>
      <div className="veil" />
      <div className="relative z-10 lg:sticky lg:top-0 lg:h-[96px] lg:pt-[48px]">
        <button className="link flex min-h-11 items-center gap-2" onClick={onBack}><Arrow dir="left" />{L("Back", "ফিরুন")}</button>
      </div>
      {column.map((slug) => <BookText key={slug} book={bookBySlug(slug)} {...actions} />)}
    </main>
  );
}

const VIEWS: { id: BookView; name: Bi }[] = [
  { id: "front", name: { en: "Front", bn: "সামনে" } },
  { id: "spine", name: { en: "Spine", bn: "পাশে" } },
  { id: "back", name: { en: "Back", bn: "পিছনে" } },
];
/** Turns the book on the picture. */
export function ViewTab({ view, onView }: { view: BookView; onView: (v: BookView) => void }) {
  const { L, pick } = useLang();
  return (
    <div ref={(el) => { DECK.tab = el; }} className="pointer-events-none fixed left-4 top-[var(--top)] z-20 flex h-[46svh] w-[calc(100%-32px)] items-end justify-center lg:h-[calc(100svh-var(--top)-var(--foot-open))] lg:w-[calc((100%-32px)*0.6)]">
      <div className="tab bar pointer-events-auto flex items-center gap-1 px-2 pt-1.5" role="group" aria-label={L("Side of the book", "বইয়ের কোন দিক")}>
        {VIEWS.map((v) => <button key={v.id} className="chip" aria-pressed={v.id === view} onClick={() => onView(v.id)}>{pick(v.name)}</button>)}
      </div>
    </div>
  );
}

/** Two books to read next, each with a reason that is true of it. */
function nextBooks(b: Book): { book: Book; why: Bi }[] {
  const room = roomById(b.room);
  const same = inRoom(b.room), mate = same.length > 1 ? same[(same.indexOf(b) + 1) % same.length] : null;
  const near = BOOKS.filter((x) => x.room !== b.room).sort((x, y) => Math.abs(x.pages - b.pages) - Math.abs(y.pages - b.pages));
  const other = (x: Book) => ({ book: x, why: { en: `About as long, but the light is different: ${roomById(x.room).name.en.toLowerCase()}.`, bn: `মোটামুটি একই দৈর্ঘ্যের, তবে আলোটা আলাদা: ${roomById(x.room).name.bn}।` } });
  return mate
    ? [{ book: mate, why: { en: `From the same room: ${room.name.en.toLowerCase()}.`, bn: `একই ঘরের বই: ${room.name.bn}।` } }, other(near[0])]
    : [other(near[0]), other(near.find((x) => x.room !== near[0].room)!)];
}

function BookText({ book, onBook, onAdd, onRemoveOne, inCart, onOpenBook, dedications, onDedication }: Actions & { book: Book }) {
  const { L, pick, num } = useLang();
  const [signing, setSigning] = useState(() => !!dedications[book.slug]);
  const dedication = dedications[book.slug] ?? NO_DEDICATION;
  const heard = STORIES.filter((s) => s.book === book.slug);
  const link = (p: { name: string; url: string }, label: string) => (
    <a className="link-u inline-flex min-h-11 items-center" href={p.url} target="_blank" rel="noreferrer">{label}</a>
  );

  const row = (f: Format, name: string, words?: string) => {
    const qty = inCart(book.slug, f);
    return (
      <div className="flex min-h-[104px] items-center justify-between gap-3">
        <span><span className="block">{name}</span><Price of={priceFor(book, f)} size="l" /></span>
        {qty ? (
          <span className="flex w-[148px] items-center justify-between">
            <button className="round" onClick={() => onRemoveOne(book.slug, f)} aria-label={L(`Remove one: ${name}`, `একটা কমান: ${name}`)}>−</button>
            <span className="label" aria-live="polite">{L(`${qty} in cart`, `কার্টে ${num(qty)}`)}</span>
            <button className="round" onClick={() => onAdd(book.slug, f)} aria-label={L(`Add one more: ${name}`, `আরও একটা: ${name}`)}>+</button>
          </span>
        ) : (
          <button className={`pill w-[148px] !px-0 ${f === "print" || signing ? "pill-ink" : ""}`} onClick={() => onAdd(book.slug, f, words)}>{L("Add to cart", "কার্টে রাখুন")}</button>
        )}
      </div>
    );
  };

  return (
    <article data-book={book.slug} className="pb-28 lg:pb-40" aria-label={pick(book.title)}>
      <p className="muted">{pick(roomById(book.room).name)}, {pick(FORMS[book.form]).toLowerCase()}, {num(book.year)}</p>
      <h2 lang="bn" className="title-1 mt-2">{book.title.bn}</h2>
      <p className="lead mt-1" lang="en">{book.title.en}</p>
      <p className="muted mt-2">{pick(SITE.author)}</p>

      <p className="lead mt-10">{pick(book.hook)}</p>
      <p className="mt-5 max-w-[60ch] text-[17px] leading-[1.7]">{pick(book.synopsis)}</p>

      <section className="rule mt-12 pt-3">
        {canSell(book) ? (
          <>
            {row("print", pick(BINDING[book.binding]))}
            <div className="rule-dotted">
              {signing ? (
                <>
                  {row("signed", L("Signed by him", "ওঁর সই করা"), written(dedication) || undefined)}
                  <div className="rise pb-8 pt-2">
                    <DedicationForm id={book.slug} value={dedication} onChange={(d) => onDedication(book.slug, d)} onSee={() => onOpenBook(book.slug)} />
                  </div>
                </>
              ) : (
                <div className="flex min-h-[104px] items-center justify-between gap-3">
                  <span><span className="block">{L("Signed by him", "ওঁর সই করা")}</span><Price of={priceFor(book, "signed")} size="l" /></span>
                  <button className="pill w-[148px] !px-0" onClick={() => setSigning(true)}>{L("Get it signed", "সই করা কপি নিন")}</button>
                </div>
              )}
            </div>
            <p className="label muted rule-dotted pt-4">
              {L("Concept: selling here needs the publisher’s permission first.", "খসড়া: এখানে বিক্রির জন্য আগে প্রকাশকের অনুমতি লাগবে।")}
            </p>
            {book.partner && link(book.partner, L(`Also at ${book.partner.name}`, `${book.partner.name}-এও পাবেন`))}
          </>
        ) : (
          <div className="py-5">
            <p>{L("We haven’t confirmed the price of this one, so it isn’t on sale here.", "এই বইটার দাম এখনও নিশ্চিত নয়, তাই এখানে বিক্রি হচ্ছে না।")}</p>
            {link(SHOP, L(`His other books at ${SHOP.name}`, `${SHOP.name}-এ ওঁর অন্য বই`))}
          </div>
        )}
      </section>

      <button className="pill mt-6" onClick={() => onOpenBook(book.slug)}>{L("Read the first pages", "প্রথম কয়েক পাতা পড়ুন")}</button>

      {heard.length > 0 && (
        <section className="rule mt-14 pt-7">
          <h3 className="title-2">{L("Hear it", "শুনুন")}</h3>
          {heard.map((s) => (
            <p key={s.id} className="mt-3">
              <a className="link-u" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.title.en} ${s.show.en}`)}`} target="_blank" rel="noreferrer">
                <span lang="bn">{s.title.bn}</span>
              </a>, {pick(s.show)}, {num(pick(s.plays))}
            </p>
          ))}
        </section>
      )}

      {book.contentNote && (
        <details className="rule mt-14 pt-5">
          <summary className="link min-h-8 cursor-pointer">{L("Content note", "পড়ার আগে")}</summary>
          <p className="mt-1">{pick(book.contentNote)}</p>
        </details>
      )}

      <dl className="rule mt-10 pt-4">
        {([
          [L("Publisher", "প্রকাশক"), pick(book.publisher)],
          [L("Pages", "পাতা"), num(book.pages)],
          [L("Binding", "বাঁধাই"), pick(BINDING[book.binding])],
          ["ISBN", book.isbn ?? L("To confirm", "জানা যায়নি")],
          [L("Language", "ভাষা"), L("Bengali", "বাংলা")],
        ]).map(([k, v], i) => (
          <div key={k} className={`${i ? "rule-dotted" : ""} grid grid-cols-[128px_1fr] gap-4 py-3`}>
            <dt className="muted">{k}</dt><dd>{v}</dd>
          </div>
        ))}
      </dl>

      <section className="rule mt-14 pt-7">
        <h3 className="title-2">{L("Read next", "এরপর পড়ুন")}</h3>
        {nextBooks(book).map(({ book: b, why }, i) => (
          <button key={b.slug} className={`${i ? "rule-dotted" : ""} link flex w-full items-center gap-5 py-5 text-left`} onClick={() => onBook(b.slug)}>
            <Cover book={b} className="h-[96px] w-[65px]" />
            <span><span lang="bn" className="serif block text-[21px] leading-[1.4]">{b.title.bn}</span><span className="muted">{pick(why)}</span></span>
          </button>
        ))}
      </section>
    </article>
  );
}

/** Keeps the price within thumb’s reach on phones. */
export function BuyBar({ book, inCart, onAdd }: { book: Book; inCart: Actions["inCart"]; onAdd: Actions["onAdd"] }) {
  const { L, pick, num } = useLang();
  if (!canSell(book)) return null;
  const qty = inCart(book.slug, "print");
  return (
    <div className="sheet fixed inset-x-4 bottom-4 z-40 flex items-center justify-between gap-2 py-1.5 pl-5 pr-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.18)] lg:hidden">
      <span>{pick(BINDING[book.binding])}</span>
      <Ticket price={priceFor(book, "print")} onClick={() => onAdd(book.slug, "print")} label={qty ? L(`In cart: ${qty}`, `কার্টে ${num(qty)}`) : L("Add to cart", "কার্টে রাখুন")} />
    </div>
  );
}
