import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BOOKS, STORIES, canSell, inRoom, priceFor, roomById, type Book, type Format } from "../site.config";
import { DECK, SIDES_AT } from "../motion";
import { loadFonts, pageDataURL } from "../textures";
import { useLang, type Bi } from "../i18n";
import { Kind, LitCover, Price } from "../components/Paper";
import { Lines, useScrub } from "../components/Reveal";
import Modal from "../components/Modal";
import DedicationForm, { written, type Dedication } from "../components/DedicationForm";

const SHOP = { name: "Boighar", url: "https://boighar.in/product-tag/sayak-aman/" };
const BINDING: Record<Book["binding"], Bi> = { hardcover: { en: "hardcover", bn: "হার্ডকভার" }, paperback: { en: "paperback", bn: "পেপারব্যাক" } };
const SIDES: Bi[] = [{ en: "Front", bn: "সামনে" }, { en: "Back cover", bn: "পিছনে" }, { en: "Spine", bn: "পাশে" }];
const FIRST_PAGES = [2, 3]; // of the sample: what the book is, and the first page of the text

interface Actions {
  onBook: (slug: string) => void;
  onAdd: (slug: string, f: Format, inscription?: string) => void;
  onRemoveOne: (slug: string, f: Format) => void;
  inCart: (slug: string, f: Format) => number;
  onOpenBook: (slug: string) => void;
}

/**
 * A book's own page. It opens on the book's poster, with the ways to buy it underneath. Where the
 * window is wide enough the book then stays in the middle and turns as the page is scrolled: its
 * back cover comes round with the story, its spine with the facts. Elsewhere they follow in turn.
 */
export default function Detail({
  book, turning, side, gone, onGo, onBack, onShelf, dedication, onDedication, ...actions
}: Actions & {
  book: Book;
  turning: boolean;
  side: number; // which side of the book is in view
  gone: boolean; // the book has scrolled away
  onGo: (y: number) => void; // glide to a place on the page
  onBack: () => void;
  onShelf: () => void; // to this book where it stands among the others
  dedication: Dedication;
  onDedication: (d: Dedication) => void;
}) {
  const { lang, L, pick, num } = useLang();
  const { onBook, onAdd, onRemoveOne, inCart, onOpenBook } = actions;
  const [signing, setSigning] = useState(false);
  const turns = useRef<HTMLElement>(null);
  useLayoutEffect(() => { DECK.turns = turns.current; return () => { DECK.turns = null; }; }, []);

  /** Glide to where a side of the book is in view. */
  const show = (i: number) => { const el = turns.current!; onGo((el.offsetHeight - window.innerHeight) * SIDES_AT[i]); };
  // the keyboard can reach words that are still out of view: the book turns to them
  const reach = (i: number) => (turning ? { onFocus: () => { if (side !== i) show(i); } } : {});

  const heard = STORIES.filter((s) => s.book === book.slug);
  const sold = canSell(book);
  const link = (p: { name: string; url: string }, label: string) => <a className="link-u bar inline-flex min-h-11 items-center" href={p.url} target="_blank" rel="noreferrer">{label}</a>;
  const print = {
    qty: inCart(book.slug, "print"), price: priceFor(book, "print"), solid: true,
    label: L("Add to cart", "কার্টে রাখুন"), held: (n: number) => L(`${n} in the cart`, `কার্টে ${num(n)}টি`),
    onAdd: () => onAdd(book.slug, "print"), onLess: () => onRemoveOne(book.slug, "print"),
  };
  const signed = {
    qty: inCart(book.slug, "signed"), price: priceFor(book, "signed"),
    label: L("Get it signed", "সই করা কপি নিন"), held: (n: number) => L(`${n} signed`, `সই করা ${num(n)}টি`),
    onAdd: () => (inCart(book.slug, "signed") ? onAdd(book.slug, "signed") : setSigning(true)), onLess: () => onRemoveOne(book.slug, "signed"),
  };
  const inside = <button className={sold ? "link-u bar min-h-11" : "pill pill-ink"} onClick={() => onOpenBook(book.slug)}>{L("Look inside", "খুলে দেখুন")}</button>;

  return (
    <main className="book-page view" data-turning={turning || undefined}>
      <section ref={turns} id="book" className="turns" data-side={side}>
        <div className="turns-stage">
          <div className="poster-words turns-front" {...reach(0)}>
            <h1 className={lang === "en" ? "title-3" : "sr-only"}>{pick(book.title)}</h1>
            <p className="hook"><Kind of={book} /></p>
            <div className="ways">
              {sold ? <><Way {...print} /><Way {...signed} />{inside}</> : (
                <>
                  {inside}
                  <p className="ways-note bar">{L("Not on sale here yet. ", "এখানে এখনও বিক্রি শুরু হয়নি। ")}<a className="link-u" href={SHOP.url} target="_blank" rel="noreferrer">{L(`His other books at ${SHOP.name}`, `${SHOP.name}-এ ওঁর অন্য বই`)}</a></p>
                </>
              )}
            </div>
          </div>

          <div className="turns-story" data-block {...reach(1)}>
            <p className="turns-hook">{pick(book.hook)}</p>
            <div className="turns-text">
              <p className="reading">{pick(book.synopsis)}</p>
              {book.contentNote && (
                <details className="mt-5">
                  <summary className="link-u bar min-h-11 w-fit cursor-pointer content-center">{L("Content note", "পড়ার আগে")}</summary>
                  <p className="bar mt-1">{pick(book.contentNote)}</p>
                </details>
              )}
            </div>
          </div>

          <div className="turns-facts" data-block>
            <div>
              <p className="figure">{num(book.pages)}</p>
              <p className="hook">{L(`pages, ${BINDING[book.binding].en}`, `পাতা, ${BINDING[book.binding].bn}`)}</p>
            </div>
            <div>
              <p className="figure">{num(book.year)}</p>
              <p className="hook">{pick(book.publisher)}</p>
              <p className="label mt-1">{L("In Bengali. ", "বাংলায়। ")}{book.isbn ? `ISBN ${book.isbn}` : L("ISBN to confirm", "ISBN জানা যায়নি")}</p>
            </div>
          </div>
        </div>
      </section>

      <div ref={(el) => { DECK.foot = el; }} className="foot bar" data-block>
        <button className="link min-h-11" onClick={onShelf}>{L(`All ${BOOKS.length} books`, `সব ${num(BOOKS.length)}টা বই`)}</button>
        {turning && (
          <div className="sides" role="group" aria-label={L("Side of the book", "বইয়ের কোন দিক")}>
            {SIDES.map((s, i) => (
              <button key={s.en} className="nav-link" aria-current={side === i || undefined} onClick={() => show(i)}>{pick(s)}</button>
            ))}
          </div>
        )}
      </div>

      <Inside book={book} inscription={written(dedication)} onOpen={() => onOpenBook(book.slug)} />

      {heard.length > 0 && (
        <section id="hear" className="sec !pt-0" data-block>
          <Lines className="side-title" lines={[L("Hear it", "শুনুন")]} />
          <ul className="heard">
            {heard.map((s) => (
              <li key={s.id}>
                <a className="heard-story" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.title.en} ${s.show.en}`)}`} target="_blank" rel="noreferrer">
                  <span lang="bn" className="title-1">{s.title.bn}</span>
                  <span className="hook">{pick(s.show)}, {num(pick(s.plays))}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Next book={book} onBook={onBook} />

      <div className="book-end label" data-block>
        <button className="pill" onClick={onBack}>{L("Back to the books", "বইয়ের কাছে ফিরুন")}</button>
        {sold && book.partner && link(book.partner, L(`Also at ${book.partner.name}`, `${book.partner.name}-এও পাবেন`))}
        <p>
          {sold
            ? L("Concept: selling here needs the publisher’s permission first.", "খসড়া: এখানে বিক্রির জন্য আগে প্রকাশকের অনুমতি লাগবে।")
            : L("Concept: the price and the right to sell are still to be confirmed.", "খসড়া: দাম আর বিক্রির অনুমতি এখনও নিশ্চিত হয়নি।")}
        </p>
      </div>

      {/* once the poster has gone, the way to buy stays within reach */}
      {sold && (
        <div className="buy-bar" data-on={gone || undefined} inert={!gone} data-block><Way {...print} /></div>
      )}

      {signing && (
        <Modal label={L("Get it signed", "সই করা কপি নিন")} onClose={() => setSigning(false)} className="max-w-[560px] p-7 sm:p-11">
          <h2 className="title-1">{L("Signed by him", "ওঁর হাতের সই")}</h2>
          <p className="mt-3">{L("He copies this in by hand, signs it, and the book leaves within seven days.", "উনি নিজের হাতে এটা লিখে সই করে দেবেন, সাত দিনের মধ্যে বই রওনা দেবে।")}</p>
          <DedicationForm id={book.slug} value={dedication} onChange={onDedication} />
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2">
            <button className="pill pill-ink" onClick={() => { onAdd(book.slug, "signed", written(dedication) || undefined); setSigning(false); }}>{L("Add to cart", "কার্টে রাখুন")}<Price of={signed.price} /></button>
            <button className="link-u bar min-h-11" onClick={() => onOpenBook(book.slug)} disabled={!written(dedication)}>{L("See it on the title page", "প্রথম পাতায় দেখুন")}</button>
          </div>
        </Modal>
      )}
    </main>
  );
}

/** One way to buy it. Once it is in the cart, the same button counts the copies. */
function Way({ solid = false, label, held, price, qty, onAdd, onLess }: {
  solid?: boolean;
  label: string;
  held: (n: number) => string;
  price: number;
  qty: number;
  onAdd: () => void;
  onLess: () => void;
}) {
  const { L } = useLang();
  const next = useRef<HTMLButtonElement>(null), pressed = useRef(false);
  // whoever pressed it keeps their place when one button gives way to another
  useEffect(() => { if (pressed.current) next.current?.focus({ preventScroll: true }); pressed.current = false; }, [qty > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const press = (fn: () => void) => () => { pressed.current = true; fn(); };
  return qty ? (
    <div className={`pill stepper ${solid ? "pill-ink" : ""}`}>
      <button onClick={press(onLess)} aria-label={L(`Remove one: ${label}`, `একটা কমান: ${label}`)}>−</button>
      <span aria-live="polite">{held(qty)}</span>
      <button ref={next} onClick={onAdd} aria-label={L(`Add one more: ${label}`, `আরও একটা: ${label}`)}>+</button>
    </div>
  ) : (
    <button ref={next} className={`pill ${solid ? "pill-ink" : "pill-quiet"}`} onClick={press(onAdd)}>{label} <Price of={price} /></button>
  );
}

/** The first pages, lying open. They come together from the two sides as they are scrolled up to. */
function Inside({ book, inscription, onOpen }: { book: Book; inscription: string; onOpen: () => void }) {
  const { L } = useLang();
  const wrap = useRef<HTMLElement>(null), spread = useRef<HTMLButtonElement>(null);
  const [pages, setPages] = useState<string[]>([]);
  useEffect(() => {
    // drawn only when they are about to be seen
    let gone = false;
    const see = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      see.disconnect();
      void loadFonts().then(() => { if (!gone) setPages(FIRST_PAGES.map((i) => pageDataURL(book, i, inscription))); });
    }, { rootMargin: "120% 0px" });
    see.observe(wrap.current!);
    return () => { gone = true; see.disconnect(); };
  }, [book, inscription]);
  useScrub(wrap, ["start end", "center 0.62"], (p) => spread.current?.style.setProperty("--p", p.toFixed(4)));
  return (
    <section ref={wrap} id="pages" className="sec" data-block>
      <Lines className="side-title" lines={[L("The first pages", "প্রথম কয়েক পাতা")]} />
      <button ref={spread} className="spread" onClick={onOpen} aria-label={L("Open the book", "বইটা খুলুন")}>
        {FIRST_PAGES.map((i, k) => <span key={i} className="spread-page">{pages[k] && <img src={pages[k]} alt="" className="fade" draggable={false} />}</span>)}
      </button>
      <button className="pill" onClick={onOpen}>{L("Open the book", "বইটা খুলুন")}</button>
    </section>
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

function Next({ book, onBook }: { book: Book; onBook: (slug: string) => void }) {
  const { lang, pick } = useLang();
  const wrap = useRef<HTMLElement>(null), row = useRef<HTMLDivElement>(null);
  useScrub(wrap, ["start end", "end start"], (p) => row.current?.style.setProperty("--p", p.toFixed(4)));
  return (
    <section ref={wrap} id="next" className="sec !pt-0" data-block>
      <div ref={row} className="next">
        <Lines className="side-title" lines={lang === "bn" ? ["এরপর", "পড়ুন"] : ["Read", "next"]} />
        {nextBooks(book).map(({ book: b, why }) => (
          <button key={b.slug} className="next-book" onClick={() => onBook(b.slug)}>
            <LitCover book={b} />
            <span className="title-2">{pick(b.title)}</span>
            <span className="label">{pick(why)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
