import { useState } from "react";
import { BOOKS, FEATURED, SITE, STORIES, bookBySlug, canSell, roomById, spellings, type Arrange, type Book, type Story } from "../site.config";
import { CREDITS, SCENES } from "../scenes";
import { DECK, PINNED, SECTION } from "../motion";
import { SECTIONS, lit, wear } from "../ink";
import { isOnAir, useClock } from "../clock";
import { matches, useLang, type Bi } from "../i18n";
import { Countdown, EmailForm } from "../components/Chrome";
import { Arrow } from "../components/Icons";
import { Buy, Cover, Price } from "../components/Paper";
import Lettering from "../components/Lettering";
import DedicationForm, { type Dedication } from "../components/DedicationForm";

const KINDS: { id: Arrange; name: Bi }[] = [
  { id: "room", name: { en: "Room", bn: "ঘর" } },
  { id: "newest", name: { en: "Newest", bn: "নতুন আগে" } },
  { id: "length", name: { en: "Length", bn: "দৈর্ঘ্য" } },
];

export default function Home({
  night, selected, order, onSelect, arrange, onArrange, flat, canUnflat, onFlat, onOpenBook, onViewBook, onShow, dedication, onDedication,
}: {
  night: boolean;
  selected: string;
  order: string[];
  onSelect: (slug: string) => void;
  arrange: Arrange;
  onArrange: (k: Arrange) => void;
  flat: boolean; // plain list instead of the shelf
  canUnflat: boolean;
  onFlat: (v: boolean) => void;
  onOpenBook: (slug: string) => void;
  onViewBook: (slug: string) => void;
  onShow: (slug: string) => void; // on the shelf
  dedication: Dedication;
  onDedication: (d: Dedication) => void;
}) {
  const { L, pick } = useLang();
  const at = order.indexOf(selected), n = order.length;
  const step = (d: number) => onSelect(order[(at + d + n) % n]);
  const b = bookBySlug(selected), room = roomById(b.room);
  return (
    <main>
      <h1 className="sr-only">{L("Books by Sayak Aman", "সায়ক আমানের বই")}</h1>
      <ul className="sr-only">
        {FEATURED.map((slug) => <li key={slug}><a href={`#/book/${slug}`} tabIndex={-1}>{pick(bookBySlug(slug).title)}</a></li>)}
      </ul>

      {/* the scroll length that carries the books, the shelf’s arrival and its rest */}
      <div style={{ height: `calc(100svh * ${SECTION * PINNED + 1})` }}>
        <div ref={(el) => { DECK.pin = el; }} style={{ height: "100svh" }} />
      </div>

      {/* laid over the shelf; faded and moved together with it by the frame loop */}
      <section
        ref={(el) => { DECK.shelfUI = el; }}
        className="shelf"
        style={{ visibility: "hidden", opacity: 0 }}
        aria-label={L("All the books", "সব বই")}
      >
        {flat && <List order={order} onViewBook={onViewBook} />}
        <div className="shelf-bar bar" data-flat={flat || undefined}>
          {!flat && (
            <>
              <span className="hidden whitespace-nowrap xl:block" aria-live="polite">
                <span className="sr-only">{pick(b.title)}, </span><span className="title-2 mr-3">{pick(room.name)}</span>{!night && pick(room.light)}
              </span>
              <span className="flex items-center justify-center gap-2">
                <button className="hit link max-sm:!hidden" onClick={() => step(-1)} aria-label={L("Previous book", "আগের বই")}><Arrow dir="left" /></button>
                <Buy price={canSell(b) ? b.listPrice : undefined} label={L("See the book", "বইটা দেখুন")} onClick={() => onViewBook(selected)} />
                <button className="pill" onClick={() => onOpenBook(selected)}>{L("Open it", "খুলে দেখুন")}</button>
                <button className="hit link max-sm:!hidden" onClick={() => step(1)} aria-label={L("Next book", "পরের বই")}><Arrow dir="right" /></button>
              </span>
            </>
          )}
          <span className="flex items-center justify-center gap-1 xl:justify-end">
            <span className="flex items-center gap-1" role="group" aria-label={L("Arrange by", "সাজান")}>
              <span className="mr-1 hidden sm:inline">{L("Arrange by", "সাজান")}</span>
              {KINDS.map((k) => (
                <button key={k.id} className="chip" onClick={() => onArrange(k.id)} aria-pressed={arrange === k.id}>{pick(k.name)}</button>
              ))}
            </span>
            {canUnflat && (
              <button className="link-u ml-2 min-h-11 whitespace-nowrap sm:ml-4" onClick={() => onFlat(!flat)}>{flat ? L("Back to the shelf", "তাকে ফিরুন") : L("See as a list", "তালিকায় দেখুন")}</button>
            )}
          </span>
        </div>
      </section>

      <Finder night={night} onViewBook={onViewBook} />
      <TonightTeaser />
      <Signed night={night} dedication={dedication} onDedication={onDedication} onOpenBook={onOpenBook} />
      <About night={night} onShow={onShow} />
      <Footer night={night} />
    </main>
  );
}

function List({ order, onViewBook }: { order: string[]; onViewBook: (slug: string) => void }) {
  const { L, pick, num } = useLang();
  return (
    <div className="rise pointer-events-auto mx-auto max-h-[calc(100%-64px)] max-w-[1180px] overflow-y-auto pt-2 xl:max-h-[84.5%]" data-block>
      {order.map((slug) => {
        const b = bookBySlug(slug);
        return (
          <button key={slug} className="list-row" onClick={() => onViewBook(slug)}>
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-4"><span lang="bn" className="title-2 !text-[30px]">{b.title.bn}</span><span className="label">{b.title.en}</span></span>
            <span className="hidden sm:block">{pick(roomById(b.room).name)}</span>
            <span className="hidden sm:block">{num(b.year)}</span>
            <span className="hidden whitespace-nowrap sm:block">{num(b.pages)} {L("pages", "পাতা")}</span>
            <span className="text-right">{b.listPrice ? <Price of={b.listPrice} /> : <span className="label">{L("Price to confirm", "দাম জানা যায়নি")}</span>}</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Heard it? Now read it. ─────────────────────────────────────────────────
/** The whole section is printed in the ink of the book that has been found. */
function Finder({ night, onViewBook }: { night: boolean; onViewBook: (slug: string) => void }) {
  const { lang, L, pick, num } = useLang();
  const [q, setQ] = useState("");
  const [chosen, setChosen] = useState("kuashar-phool");
  const names = (s: Story) => [s.title.bn, s.title.en, ...s.alsoSpelled];
  const found = STORIES.filter((s) => matches(q, names(s)));
  // nothing by that name on air, but there may be a book
  const books = q.trim() && !found.length ? BOOKS.filter((b) => matches(q, spellings(b))).slice(0, 3) : [];
  const typed = !!q.trim();
  const story = found.find((s) => s.id === chosen) ?? (typed ? found[0] : undefined);
  const out = story ? story.book : books[0]?.slug ?? null;
  const book = out ? bookBySlug(out) : null;

  return (
    <section id="listen" data-sec className="section" style={wear(book ? lit(book, night) : SECTIONS.footer)} data-block>
      <div className="veil" />
      <Lettering as="h2" lang={lang} tall={0.42} text={L("Heard it? Now read it.", "শুনেছেন? এবার পড়ুন।")} />
      <div className="heard">
        <div>
          <p className="lead max-w-[21em]">{L("Many people know his stories by ear. Find the one you remember, and here is its book.", "ওঁর গল্প অনেকেই কানে শুনে চেনেন। যেটা মনে আছে খুঁজে নিন, বইটা এখানেই।")}</p>
          <label htmlFor="heard" className="sr-only">{L("The story you heard", "যে গল্পটা শুনেছেন")}</label>
          <input id="heard" className="field mt-7" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("Type its name, in Bengali or English", "নামটা লিখুন, বাংলা বা ইংরেজিতে")} autoComplete="off" />
          <div className="mt-6">
            {found.map((s) => (
              <button key={s.id} className="story" onClick={() => setChosen(s.id)} aria-pressed={s === story}>
                <span lang="bn" className="story-name">{s.title.bn}</span>
                <span className="label text-right">{pick(s.show)}<span className="block">{num(pick(s.plays))}</span></span>
              </button>
            ))}
          </div>
        </div>

        <div key={`${story?.id}${out}`} role="status" className="lg:sticky lg:top-[88px] lg:self-start">
          {book ? (
            <div className="pulled">
              <Cover book={book} />
              <div className="fade grid justify-items-start gap-4">
                <p lang="bn" className="title-2">{book.title.bn}</p>
                <p>
                  {story?.line ? num(pick(story.line)) : L("No recording on this list yet, but there is a book by that name.", "এই তালিকায় এখনও রেকর্ডিং নেই, তবে এই নামে একটা বই আছে।")}
                </p>
                <Buy price={canSell(book) ? book.listPrice : undefined} label={L("See the book", "বইটা দেখুন")} onClick={() => onViewBook(book.slug)} />
              </div>
            </div>
          ) : story ? (
            <div className="fade max-w-[520px]">
              <p className="lead mb-7">{L(`We haven’t confirmed which book ${story.title.en} is in. Leave an email and we’ll tell you.`, `‘${story.title.bn}’ কোন বইয়ে আছে, এখনও নিশ্চিত নয়। ইমেল দিয়ে রাখুন, জানলে জানাব।`)}</p>
              <EmailForm id="story-email" label={L("Your email", "আপনার ইমেল")} button={L("Tell me", "জানাবেন")} done={L("Done. We’ll write when it’s settled.", "হয়ে গেছে। নিশ্চিত হলে লিখব।")} />
            </div>
          ) : (
            <p className="lead fade">{typed
              ? L("Nothing on this frequency. Try part of the title.", "এই ফ্রিকোয়েন্সিতে কিছু নেই। নামের একটা অংশ লিখে দেখুন।")
              : L("Pick a story from the list.", "তালিকা থেকে একটা গল্প বেছে নিন।")}</p>
          )}
        </div>
      </div>
    </section>
  );
}

// ─── Tonight ────────────────────────────────────────────────────────────────
function TonightTeaser() {
  const { lang, L } = useLang();
  const air = useClock(isOnAir);
  const scene = SCENES["bhasanbari"];
  return (
    <section id="tonight" data-sec className="section dark flex min-h-svh flex-col justify-between gap-16" style={wear(SECTIONS.tonight)} data-block>
      <img className="print" src={scene.src} alt="" loading="lazy" style={{ objectPosition: "50% 82%" }} />
      <div className="relative">
        <Lettering as="h2" lang={lang} tall={0.5} text={air ? L("It’s past ten.", "দশটা বেজে গেছে।") : L("The story opens at ten.", "গল্প খুলবে রাত দশটায়।")} />
      </div>
      <div className="relative grid gap-10 lg:grid-cols-2 lg:items-end lg:gap-[72px]">
        <p className="lead max-w-[21em]">{L("One free story at a time, open to everyone from ten at night to five in the morning, Kolkata time.", "একবারে একটাই গল্প, বিনামূল্যে, সবার জন্য। খোলা থাকে রাত দশটা থেকে ভোর পাঁচটা, কলকাতার সময়ে।")}{!air && <> <Countdown />.</>}</p>
        {air
          ? <a href="#/tonight" className="pill pill-ink justify-self-start">{L("Read tonight’s story", "আজকের গল্প পড়ুন")}</a>
          : <EmailForm id="tonight-email" label={L("Asleep by ten? We’ll send it to you.", "দশটায় ঘুমিয়ে পড়েন? পাঠিয়ে দেব।")} button={L("Send it at ten", "দশটায় পাঠান")} done={L("Done. It will reach you at ten tonight.", "হয়ে গেছে। আজ রাত দশটায় পৌঁছে যাবে।")} />}
      </div>
    </section>
  );
}

// ─── Signed by him ──────────────────────────────────────────────────────────
function Signed({ night, dedication, onDedication, onOpenBook }: { night: boolean; dedication: Dedication; onDedication: (d: Dedication) => void; onOpenBook: (slug: string) => void }) {
  const { lang, L } = useLang();
  const b = bookBySlug("kuashar-phool");
  return (
    <section id="signed" data-sec className="section" style={wear(lit(SECTIONS.signed, night))} data-block>
      <div className="veil" />
      <div className="signed">
        {/* the title page, with the reader’s words where his hand would write them */}
        <div className="leaf" lang="bn" aria-hidden>
          <p className="text-[clamp(30px,3.6vw,52px)] leading-[1.3]">{b.title.bn}</p>
          <p className="mt-1 text-[clamp(17px,1.6vw,23px)]">{SITE.author.bn}</p>
          <p className="mt-[16%] min-h-[4.5em] whitespace-pre-wrap break-words text-left text-[clamp(21px,2vw,30px)] leading-[1.55]">
            {dedication.name || dedication.message
              ? <>{dedication.name}{"\n"}{dedication.message}</>
              : <span className="opacity-70">{L("The name you type is written here.", "যে নামটা লিখবেন, সেটা এখানে থাকবে।")}</span>}
          </p>
        </div>
        <div className="lg:pb-10">
          <Lettering as="h2" lang={lang} tall={0.4} text={L("Signed by him", "ওঁর হাতের সই")} />
          <p className="lead mt-5 max-w-[21em]">{L("Tell him who the book is for. He writes it in by hand, signs it, and it leaves within seven days.", "বইটা কার জন্য, লিখে দিন। উনি নিজের হাতে লিখে সই করে দেবেন, সাত দিনের মধ্যে বই রওনা দেবে।")}</p>
          <div className="mt-8 max-w-[560px]">
            <DedicationForm id="home" value={dedication} onChange={onDedication} onSee={() => onOpenBook(b.slug)} />
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── About him ──────────────────────────────────────────────────────────────
const FIRST = Math.min(...BOOKS.map((b) => b.year)), LATEST = Math.max(...BOOKS.map((b) => b.year));
const YEARS: { year: number; books: Book[] }[] = Array.from({ length: LATEST - FIRST + 1 }, (_, i) => ({ year: FIRST + i, books: BOOKS.filter((b) => b.year === FIRST + i) }));

function About({ night, onShow }: { night: boolean; onShow: (slug: string) => void }) {
  const { lang, L, pick, num } = useLang();
  return (
    <section id="about" data-sec className="section" style={wear(lit(SECTIONS.about, night))} data-block>
      <div className="veil" />
      <div className="relative z-[1] lg:w-[54%]">
        <Lettering as="h2" lang={lang} tall={0.3} text={L("About him", "ওঁর কথা")} />
        <p className="lead mt-4 !text-wrap">
          {L(
            "Sayak Aman was born in Kolkata in 1992 and trained as an engineer before he gave that up for stories. He co-founded Midnight Horror Station, the Bengali audio series, and his work has been adapted for Sunday Suspense and Goppo Mir-er Thek. He has written more than a dozen books of horror, mystery, fantasy, love, and things that happened to him.",
            "সায়ক আমানের জন্ম ১৯৯২ সালে, কলকাতায়। ইঞ্জিনিয়ারিং পড়েছিলেন, পরে সে সব ছেড়ে গল্পে চলে আসেন। বাংলা অডিও সিরিজ মিডনাইট হরর স্টেশনের তিনি সহ-প্রতিষ্ঠাতা। তাঁর গল্প শোনা গেছে সানডে সাসপেন্স আর গপ্পো মীরের ঠেকে। ভয়, রহস্য, রূপকথা, প্রেম আর নিজের জীবনের নানা ঘটনা নিয়ে এক ডজনেরও বেশি বই লিখেছেন।"
          )}
        </p>
      </div>
      <ol className="wall mt-14" aria-label={L("His books by year. Pick one to see it on the shelf.", "সাল ধরে ওঁর বই। একটা বেছে নিন, তাকে দেখাব।")}>
        {YEARS.map(({ year, books }) => (
          <li key={year} data-empty={!books.length || undefined}>
            <span className="wall-stack">
              {books.map((b) => <button key={b.slug} onClick={() => onShow(b.slug)} aria-label={pick(b.title)} title={pick(b.title)}><Cover book={b} /></button>)}
            </span>
            <span className="wall-year">{num(year)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ─── Footer ─────────────────────────────────────────────────────────────────
function Footer({ night }: { night: boolean }) {
  const { L, pick } = useLang();
  return (
    <footer id="footer" data-sec className="section !pb-12" style={wear(lit(SECTIONS.footer, night))} data-block>
      <div className="veil" />
      <div className="grid gap-14 lg:grid-cols-2 lg:gap-[72px]">
        <EmailForm id="news" label={L("A letter when there’s a new book. Not before.", "নতুন বই এলে একটা চিঠি। তার আগে নয়।")} button={L("Write to me", "আমাকে লিখবেন")} done={L("Done. You’ll hear from us when there’s a book.", "হয়ে গেছে। বই এলেই জানাব।")} />
        <div className="label max-w-[560px] lg:justify-self-end">
          <a className="link-u title-2 inline-block !text-[26px]" href={SITE.youtube} target="_blank" rel="noreferrer">{L("Midnight Horror Station on YouTube", "ইউটিউবে মিডনাইট হরর স্টেশন")}</a>
          <p className="mt-7">
            {L(
              "Concept, not an official site. It takes no money and keeps no personal details. Titles and covers belong to Sayak Aman and his publishers, and are shown here only for this proposal.",
              "এটি একটি খসড়া, সরকারি ওয়েবসাইট নয়। এখানে টাকা নেওয়া হয় না, ব্যক্তিগত তথ্যও রাখা হয় না। বইয়ের নাম ও প্রচ্ছদের স্বত্ব সায়ক আমান ও তাঁর প্রকাশকদের, এখানে শুধু এই প্রস্তাবের জন্য দেখানো হয়েছে।"
            )}
          </p>
          <details className="mt-5">
            <summary className="link-u min-h-8 w-fit cursor-pointer">{L("Paintings on this site", "এই সাইটের ছবি")}</summary>
            <ul className="mt-3" lang="en">{CREDITS.map((c) => <li key={c}>{c}</li>)}</ul>
            <p className="mt-3">{L("All in the public domain, from Wikimedia Commons, printed here in one colour.", "সবই পাবলিক ডোমেনে, উইকিমিডিয়া কমন্স থেকে নেওয়া, এখানে এক রঙে ছাপা।")}</p>
          </details>
        </div>
      </div>
      <p className="sr-only">{pick(SITE.author)}</p>
    </footer>
  );
}
