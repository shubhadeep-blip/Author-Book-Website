import { useEffect, useRef, useState } from "react";
import { BOOKS, FORMS, STORIES, bookBySlug, canSell, inRoom, priceFor, roomById, type Book, type Format } from "../site.config";
import { isStacked, type BookView } from "../stageState";
import { DECK } from "../motion";
import { useLang, type Bi } from "../i18n";
import { Arrow } from "../components/Icons";
import { Cover, Price } from "../components/Paper";
import Lettering from "../components/Lettering";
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
      <div className="relative z-10 lg:sticky lg:top-0 lg:h-[116px] lg:pt-[60px]">
        <button className="link bar flex min-h-11 items-center gap-2" onClick={onBack}><Arrow dir="left" />{L("Back", "ফিরুন")}</button>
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
    <div ref={(el) => { DECK.tab = el; }} className="pointer-events-none fixed right-0 top-0 z-20 flex h-[calc(var(--pic)-var(--dial)-2px)] w-full items-end justify-center lg:w-1/2">
      <div className="bar pointer-events-auto flex items-center gap-1" role="group" aria-label={L("Side of the book", "বইয়ের কোন দিক")}>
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
  const { lang, L, pick, num } = useLang();
  const [signing, setSigning] = useState(() => !!dedications[book.slug]);
  const dedication = dedications[book.slug] ?? NO_DEDICATION;
  const heard = STORIES.filter((s) => s.book === book.slug);
  const link = (p: { name: string; url: string }, label: string) => (
    <a className="link-u inline-flex min-h-11 items-center" href={p.url} target="_blank" rel="noreferrer">{label}</a>
  );

  const bar = (f: Format, name: string, words?: string) => {
    const qty = inCart(book.slug, f), solid = f === "print" ? "buy-ink" : "";
    return qty ? (
      <div className={`buy ${solid}`}>
        <span><span className="buy-do" aria-live="polite">{L(`${qty} in the cart`, `কার্টে ${num(qty)}টি`)}</span>{name}</span>
        <span className="flex gap-2">
          <button className="round" onClick={() => onRemoveOne(book.slug, f)} aria-label={L(`Remove one: ${name}`, `একটা কমান: ${name}`)}>−</button>
          <button className="round" onClick={() => onAdd(book.slug, f)} aria-label={L(`Add one more: ${name}`, `আরও একটা: ${name}`)}>+</button>
        </span>
      </div>
    ) : f === "signed" && !signing ? (
      <button className="buy" onClick={() => setSigning(true)}>
        <span><span className="buy-do">{L("Get it signed", "সই করা কপি নিন")}</span>{L("With a name and a few words, in his hand", "নাম আর দু-একটা কথা, ওঁর হাতে লেখা")}</span>
        <Price of={priceFor(book, f)} size="l" />
      </button>
    ) : (
      <button className={`buy ${solid}`} onClick={() => onAdd(book.slug, f, words)}>
        <span><span className="buy-do">{L("Add to cart", "কার্টে রাখুন")}</span>{name}</span>
        <Price of={priceFor(book, f)} size="l" />
      </button>
    );
  };

  return (
    <article data-book={book.slug} className="pb-24 lg:pb-44" aria-label={pick(book.title)}>
      <Lettering as="h2" lang="bn" tall={0.2} text={book.title.bn} />
      {lang === "en" && <p className="title-2 mt-2">{book.title.en}</p>}
      <p className="mt-2">
        {pick(roomById(book.room).name)}, {pick(FORMS[book.form]).toLowerCase()}, {num(book.year)}
      </p>

      <p className="lead mt-8 max-w-[24em] short:mt-5">{pick(book.hook)}</p>
      <p className="reading mt-4 max-w-[36em] short:mt-3">{pick(book.synopsis)}</p>

      <div className="mt-8 grid gap-3 short:mt-5">
        {canSell(book) ? (
          <>
            {bar("print", pick(BINDING[book.binding]))}
            {bar("signed", L("Signed by him", "ওঁর সই করা"), written(dedication) || undefined)}
            {signing && (
              <div className="rise pb-6 pt-3">
                <DedicationForm id={book.slug} value={dedication} onChange={(d) => onDedication(book.slug, d)} onSee={() => onOpenBook(book.slug)} />
              </div>
            )}
          </>
        ) : (
          <p className="lead mb-2">{L("We haven’t confirmed the price of this one, so it isn’t on sale here.", "এই বইটার দাম এখনও নিশ্চিত নয়, তাই এখানে বিক্রি হচ্ছে না।")}</p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          <button className="pill" onClick={() => onOpenBook(book.slug)}>{L("Read the first pages", "প্রথম কয়েক পাতা পড়ুন")}</button>
          {canSell(book)
            ? book.partner && link(book.partner, L(`Also at ${book.partner.name}`, `${book.partner.name}-এও পাবেন`))
            : link(SHOP, L(`His other books at ${SHOP.name}`, `${SHOP.name}-এ ওঁর অন্য বই`))}
        </div>
        {canSell(book) && <p className="label mt-2">{L("Concept: selling here needs the publisher’s permission first.", "খসড়া: এখানে বিক্রির জন্য আগে প্রকাশকের অনুমতি লাগবে।")}</p>}
      </div>

      {heard.length > 0 && (
        <section className="mt-16">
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

      <dl className="mt-16 grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-3">
        {([
          [L("Publisher", "প্রকাশক"), pick(book.publisher)],
          [L("Pages", "পাতা"), num(book.pages)],
          [L("Binding", "বাঁধাই"), pick(BINDING[book.binding])],
          [L("Language", "ভাষা"), L("Bengali", "বাংলা")],
          ["ISBN", book.isbn ?? L("To confirm", "জানা যায়নি")],
        ]).map(([k, v]) => <div key={k}><dt className="label">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
      </dl>
      {book.contentNote && (
        <details className="mt-8">
          <summary className="link-u min-h-8 w-fit cursor-pointer">{L("Content note", "পড়ার আগে")}</summary>
          <p className="mt-2">{pick(book.contentNote)}</p>
        </details>
      )}

      <section className="mt-16">
        <h3 className="title-2">{L("Read next", "এরপর পড়ুন")}</h3>
        <div className="mt-6 grid gap-8 sm:grid-cols-2">
          {nextBooks(book).map(({ book: b, why }) => (
            <button key={b.slug} className="link flex flex-col items-start text-left" onClick={() => onBook(b.slug)}>
              <Cover book={b} className="aspect-[0.68] w-[180px]" />
              <span lang="bn" className="title-2 mt-4 !text-[28px]">{b.title.bn}</span><span className="label mt-1">{pick(why)}</span>
            </button>
          ))}
        </div>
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
    <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
      <button className="buy buy-ink !rounded-none" onClick={() => onAdd(book.slug, "print")}>
        <span><span className="buy-do">{qty ? L(`${qty} in the cart`, `কার্টে ${num(qty)}টি`) : L("Add to cart", "কার্টে রাখুন")}</span>{pick(BINDING[book.binding])}</span>
        <Price of={priceFor(book, "print")} size="l" />
      </button>
    </div>
  );
}
