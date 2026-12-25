import { useState } from "react";
import { BOOKS, FEATURED, SHELF, SITE, STORIES, bookBySlug, canSell, roomById, spellings, thickness, type Arrange, type Story } from "../site.config";
import { CREDITS } from "../scenes";
import { DECK, PINNED, SECTION } from "../motion";
import { isOnAir, useClock } from "../clock";
import { matches, useLang, type Bi } from "../i18n";
import { Countdown, EmailForm } from "../components/Chrome";
import { Arrow, Mark } from "../components/Icons";
import { Price, Ticket } from "../components/Paper";
import DedicationForm, { type Dedication } from "../components/DedicationForm";

const KINDS: { id: Arrange; name: Bi }[] = [
  { id: "room", name: { en: "Room", bn: "ঘর" } },
  { id: "newest", name: { en: "Newest", bn: "নতুন আগে" } },
  { id: "length", name: { en: "Length", bn: "দৈর্ঘ্য" } },
];

export default function Home({
  featured, selected, order, onSelect, arrange, onArrange, flat, canUnflat, onFlat, onOpenBook, onViewBook, onShow, onAbout, dedication, onDedication,
}: {
  featured: string | null; // the featured book in view, while its line should show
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
  onAbout: () => void;
  dedication: Dedication;
  onDedication: (d: Dedication) => void;
}) {
  const { L, pick, num } = useLang();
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

      <HeroTab slug={featured} onView={onViewBook} />

      {/* laid over the shelf; faded and moved together with it by the frame loop */}
      <section
        ref={(el) => { DECK.shelfUI = el; }}
        className="pointer-events-none fixed inset-x-4 top-[var(--top)] z-30 h-[calc(100svh-var(--top)-var(--foot))] [&_button]:pointer-events-auto"
        style={{ visibility: "hidden", opacity: 0 }}
        aria-label={L("All the books", "সব বই")}
      >
        {flat && <List order={order} onViewBook={onViewBook} />}
        <div className="shelf-bar bar" data-flat={flat || undefined}>
          {!flat && (
            <>
              <span className="hidden whitespace-nowrap xl:block" aria-live="polite">
                <span className="sr-only">{pick(b.title)}, </span>{pick(room.name)}<span className="by-day">. <span className="muted">{pick(room.light)}</span></span>
              </span>
              <span className="flex items-center justify-center gap-2">
                <button className="hit link max-sm:!hidden" onClick={() => step(-1)} aria-label={L("Previous book", "আগের বই")}><Arrow dir="left" /></button>
                <Ticket price={canSell(b) ? b.listPrice : undefined} label={L("See the book", "বইটা দেখুন")} onClick={() => onViewBook(selected)} />
                <button className="pill" onClick={() => onOpenBook(selected)}>{L("Open it", "খুলে দেখুন")}</button>
                <button className="hit link max-sm:!hidden" onClick={() => step(1)} aria-label={L("Next book", "পরের বই")}><Arrow dir="right" /></button>
              </span>
            </>
          )}
          <span className="flex items-center justify-center gap-1 xl:justify-end">
          <span className="flex items-center gap-1" role="group" aria-label={L("Arrange by", "সাজান")}>
            <span className="muted mr-1 hidden sm:inline">{L("Arrange by", "সাজান")}</span>
            {KINDS.map((k) => (
              <button key={k.id} className="chip" onClick={() => onArrange(k.id)} aria-pressed={arrange === k.id}>{pick(k.name)}</button>
            ))}
          </span>
          {canUnflat && (
            <button className="link-u ml-2 min-h-9 whitespace-nowrap sm:ml-4" onClick={() => onFlat(!flat)}>{flat ? L("Back to the shelf", "তাকে ফিরুন") : L("See as a list", "তালিকায় দেখুন")}</button>
          )}
          </span>
        </div>
      </section>

      <Finder onViewBook={onViewBook} />
      <TonightTeaser />
      <Signed dedication={dedication} onDedication={onDedication} onOpenBook={onOpenBook} />
      <About onShow={onShow} num={num} />
      <Footer onAbout={onAbout} />
    </main>
  );
}

/** One line about the featured book, its price or shop, and the way in. */
function HeroTab({ slug, onView }: { slug: string | null; onView: (slug: string) => void }) {
  const { L, pick } = useLang();
  const [kept, keep] = useState(FEATURED[0]);
  if (slug && slug !== kept) keep(slug);
  const b = bookBySlug(kept);
  return (
    <div className="tab hero-tab" style={{ opacity: slug ? 1 : 0, visibility: slug ? "visible" : "hidden" }} data-block>
      <p key={b.slug} className="fade text-balance">{pick(b.hook)}</p>
      <Ticket className="shrink-0" price={canSell(b) ? b.listPrice : undefined} label={L("See the book", "বইটা দেখুন")} onClick={() => onView(b.slug)} />
    </div>
  );
}

function List({ order, onViewBook }: { order: string[]; onViewBook: (slug: string) => void }) {
  const { L, pick, num } = useLang();
  const cols = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 sm:grid-cols-[minmax(0,3fr)_1.1fr_0.5fr_0.7fr_0.7fr]";
  return (
    <div className="rise pointer-events-auto mx-auto max-h-[calc(100%-56px)] xl:max-h-[84.5%] max-w-[1080px] overflow-y-auto pr-3" data-block>
      <div className={`${cols} label muted pb-2`}>
        <span>{L("Title", "নাম")}</span><span className="hidden sm:block">{L("Room", "ঘর")}</span><span className="hidden sm:block">{L("Year", "সাল")}</span>
        <span className="hidden sm:block">{L("Pages", "পাতা")}</span><span className="text-right">{L("List price", "মুদ্রিত মূল্য")}</span>
      </div>
      {order.map((slug) => {
        const b = bookBySlug(slug);
        return (
          <button key={slug} className={`${cols} rule-dotted link w-full py-2 text-left`} onClick={() => onViewBook(slug)}>
            <span className="min-w-0"><span lang="bn" className="serif block truncate text-[21px] leading-[1.45]">{b.title.bn}</span><span className="label muted block truncate">{b.title.en}</span></span>
            <span className="hidden sm:block">{pick(roomById(b.room).name)}</span>
            <span className="hidden sm:block">{num(b.year)}</span>
            <span className="hidden sm:block">{num(b.pages)}</span>
            <span className="text-right">{b.listPrice ? <Price of={b.listPrice} /> : <span className="muted">{L("To confirm", "জানা যায়নি")}</span>}</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Heard it? Now read it. ─────────────────────────────────────────────────
const ROW = SHELF.map(bookBySlug);

function Finder({ onViewBook }: { onViewBook: (slug: string) => void }) {
  const { L, pick, num } = useLang();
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
    <section id="listen" data-sec className="section" data-block>
      <div className="veil" />
      <h2 className="title-1">{L("Heard it? Now read it.", "গল্পটা শুনেছেন? এবার পড়ুন।")}</h2>
      <p className="mt-5 max-w-[560px] text-[17px]">{L("Many people know his stories by ear. Type the one you remember, and its book comes off the shelf.", "ওঁর গল্প অনেকেই কানে শুনে চেনেন। যেটা মনে আছে লিখুন, তাক থেকে তার বইটা বেরিয়ে আসবে।")}</p>
      <div className="pair mt-14 lg:mt-20">
        <div>
          <label htmlFor="heard">{L("The story you heard", "যে গল্পটা শুনেছেন")}</label>
          <input id="heard" className="field mt-2" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("Kuashar Phool, Sur, কুয়ো", "কুয়াশার ফুল, সুর, Kuyo")} autoComplete="off" />
          <div className="mt-5">
            {found.map((s, i) => (
              <button
                key={s.id}
                className={`${i ? "rule-dotted" : ""} flex min-h-[68px] w-full items-center justify-between gap-6 py-3 text-left transition-opacity ${s === story ? "" : "opacity-70 hover:opacity-100"}`}
                onClick={() => setChosen(s.id)}
                aria-pressed={s === story}
              >
                <span className="flex items-baseline gap-3">
                  <span className="on-air self-center" data-on={s === story || undefined} aria-hidden />
                  <span lang="bn" className="serif text-[22px] leading-[1.4]">{s.title.bn}</span>
                  <span className="label hidden sm:inline">{s.title.en}</span>
                </span>
                <span className="label shrink-0 text-right">{pick(s.show)}<span className="block">{num(pick(s.plays))}</span></span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mini" aria-hidden>
            {ROW.map((b) => (
              <div key={b.slug} className="mini-book" data-out={b.slug === out || undefined} style={{ background: b.cloth, color: b.foil, flex: b.slug === out ? "0 0 var(--w)" : `${thickness(b)} 1 0px`, ["--w" as string]: "min(192px, 34vw)" }}>
                <span lang="bn">{b.slug !== out && b.title.bn}</span>
                <img src={b.cover.front} alt="" loading="lazy" />
              </div>
            ))}
          </div>
          <div key={`${story?.id}${out}`} className="fade mt-9 min-h-[170px]" role="status">
            {book ? (
              <>
                <p className="title-2"><span lang="bn">{book.title.bn}</span></p>
                <p className="mt-2">
                  {story?.line ? num(pick(story.line)) : L("No recording on this list yet, but there is a book by that name.", "এই তালিকায় এখনও রেকর্ডিং নেই, তবে এই নামে একটা বই আছে।")}
                </p>
                <Ticket className="mt-6" price={canSell(book) ? book.listPrice : undefined} label={L("See the book", "বইটা দেখুন")} onClick={() => onViewBook(book.slug)} />
              </>
            ) : story ? (
              <>
                <p>{L(`We haven’t confirmed which book ${story.title.en} is in. Leave an email and we’ll tell you.`, `‘${story.title.bn}’ কোন বইয়ে আছে, এখনও নিশ্চিত নয়। ইমেল দিয়ে রাখুন, জানলে জানাব।`)}</p>
                <div className="mt-6"><EmailForm id="story-email" label={L("Your email", "আপনার ইমেল")} button={L("Tell me", "জানাবেন")} done={L("Done. We’ll write when it’s settled.", "হয়ে গেছে। নিশ্চিত হলে লিখব।")} /></div>
              </>
            ) : (
              <p>{typed
                ? L("Nothing on this frequency. Try part of the title.", "এই ফ্রিকোয়েন্সিতে কিছু নেই। নামের একটা অংশ লিখে দেখুন।")
                : L("Pick a story from the list.", "তালিকা থেকে একটা গল্প বেছে নিন।")}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Tonight ────────────────────────────────────────────────────────────────
function TonightTeaser() {
  const { L } = useLang();
  const air = useClock(isOnAir);
  return (
    <section id="tonight" data-sec className="section dark" data-block>
      <div className="veil" />
      <div className="pair items-end">
        <div>
          <p className="flex items-center gap-2.5"><span className="on-air" data-on={air || undefined} aria-hidden />{air ? L("Open now, until five", "এখন খোলা, ভোর পাঁচটা পর্যন্ত") : <Countdown />}</p>
          <h2 className="title-1 mt-5">{air ? L("It’s past ten.", "দশটা বেজে গেছে।") : L("Tonight’s story opens at ten.", "আজকের গল্প খুলবে রাত দশটায়।")}</h2>
          <p className="mt-6 max-w-[480px] text-[17px]">{L("One free story at a time, open to everyone from ten at night to five in the morning, Kolkata time.", "একবারে একটাই গল্প, বিনামূল্যে, সবার জন্য। খোলা থাকে রাত দশটা থেকে ভোর পাঁচটা, কলকাতার সময়ে।")}</p>
        </div>
        <div>
          {air
            ? <a href="#/tonight" className="pill pill-ink">{L("Read tonight’s story", "আজকের গল্প পড়ুন")}</a>
            : <EmailForm id="tonight-email" label={L("Asleep by ten? We’ll send it to you.", "দশটায় ঘুমিয়ে পড়েন? পাঠিয়ে দেব।")} button={L("Send it to me at ten", "রাত দশটায় আমাকে পাঠান")} done={L("Done. It will reach you at ten tonight.", "হয়ে গেছে। আজ রাত দশটায় পৌঁছে যাবে।")} />}
        </div>
      </div>
    </section>
  );
}

// ─── Signed by him ──────────────────────────────────────────────────────────
function Signed({ dedication, onDedication, onOpenBook }: { dedication: Dedication; onDedication: (d: Dedication) => void; onOpenBook: (slug: string) => void }) {
  const { L } = useLang();
  return (
    <section id="signed" data-sec className="section" data-block>
      <div className="veil" />
      <div className="pair">
        <div className="flex aspect-[4/3] items-end rounded-[8px] border border-dashed p-7 lg:aspect-auto lg:p-9 [border-color:var(--line)]">
          <p className="muted max-w-[300px]">{L("A photo of Sayak signing a book goes here. One real one is enough.", "এখানে থাকবে সায়কের বইয়ে সই করার একটা ছবি। একটা আসল ছবিই যথেষ্ট।")}</p>
        </div>
        <div>
          <h2 className="title-1">{L("Signed by him", "ওঁর হাতের সই")}</h2>
          <p className="mt-5 max-w-[520px] text-[17px]">{L("Tell him who the book is for. He writes it in by hand, signs it, and it leaves within seven days.", "বইটা কার জন্য, লিখে দিন। উনি নিজের হাতে লিখে সই করে দেবেন, সাত দিনের মধ্যে বই রওনা দেবে।")}</p>
          <div className="mt-10 max-w-[520px]">
            <DedicationForm id="home" value={dedication} onChange={onDedication} onSee={() => onOpenBook("kuashar-phool")} />
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── About him ──────────────────────────────────────────────────────────────
const YEARS = [...new Set(BOOKS.map((b) => b.year))].sort();

function About({ onShow, num }: { onShow: (slug: string) => void; num: (n: number) => string }) {
  const { L } = useLang();
  return (
    <section id="about" data-sec className="section section-next" data-block>
      <div className="veil" />
      <div className="pair">
        <h2 className="title-1">{L("About him", "ওঁর কথা")}</h2>
        <p className="reading max-w-[680px]">
          {L(
            "Sayak Aman was born in Kolkata in 1992 and trained as an engineer before he gave that up for stories. He co-founded Midnight Horror Station, the Bengali audio series, and his work has been adapted for Sunday Suspense and Goppo Mir-er Thek. He has written more than a dozen books of horror, mystery, fantasy, love, and things that happened to him.",
            "সায়ক আমানের জন্ম ১৯৯২ সালে, কলকাতায়। ইঞ্জিনিয়ারিং পড়েছিলেন, পরে সে সব ছেড়ে গল্পে চলে আসেন। বাংলা অডিও সিরিজ মিডনাইট হরর স্টেশনের তিনি সহ-প্রতিষ্ঠাতা। তাঁর গল্প শোনা গেছে সানডে সাসপেন্স আর গপ্পো মীরের ঠেকে। ভয়, রহস্য, রূপকথা, প্রেম আর নিজের জীবনের নানা ঘটনা নিয়ে এক ডজনেরও বেশি বই লিখেছেন।"
          )}
        </p>
      </div>
      <div className="pair mt-20 !gap-y-6 lg:mt-28">
      <h3 className="text-[17px] lg:pt-3.5">{L("Pick one to see it on the shelf.", "একটা বেছে নিন, তাকে দেখাব।")}</h3>
      <ol>
        {YEARS.map((y) => (
          <li key={y} className="rule-dotted grid grid-cols-[72px_1fr] items-baseline py-2.5 sm:grid-cols-[112px_1fr]">
            <span>{num(y)}</span>
            <span className="flex flex-wrap gap-x-8">
              {BOOKS.filter((b) => b.year === y).map((b) => (
                <button key={b.slug} lang="bn" className="serif link min-h-11 text-left text-[22px] leading-[1.4]" onClick={() => onShow(b.slug)}>{b.title.bn}</button>
              ))}
            </span>
          </li>
        ))}
      </ol>
      </div>
    </section>
  );
}

// ─── Footer ─────────────────────────────────────────────────────────────────
function Footer({ onAbout }: { onAbout: () => void }) {
  const { L, pick } = useLang();
  return (
    <footer id="footer" data-sec className="section section-next !pb-16" data-block>
      <div className="veil" />
      <div className="rule pair pt-16 lg:pt-20">
        <EmailForm id="news" label={L("A letter when there’s a new book. Not before.", "নতুন বই এলে একটা চিঠি। তার আগে নয়।")} button={L("Write to me", "আমাকে লিখবেন")} done={L("Done. You’ll hear from us when there’s a book.", "হয়ে গেছে। বই এলেই জানাব।")} />
        <div className="flex flex-wrap items-start gap-x-8 lg:justify-end">
          <button className="link min-h-11" onClick={onAbout}>{L("About him", "ওঁর কথা")}</button>
          <a className="link flex min-h-11 items-center" href={SITE.youtube} target="_blank" rel="noreferrer">{L("Midnight Horror Station on YouTube", "ইউটিউবে মিডনাইট হরর স্টেশন")}</a>
        </div>
      </div>
      <div className="label pair mt-14 !gap-y-8 lg:mt-20">
        <p className="flex gap-3">
          <Mark size={20} />
          <span className="max-w-[480px]">
            {L(
              "Concept, not an official site. It takes no money and keeps no personal details. Titles and covers belong to Sayak Aman and his publishers, and are shown here only for this proposal.",
              "এটি একটি খসড়া, সরকারি ওয়েবসাইট নয়। এখানে টাকা নেওয়া হয় না, ব্যক্তিগত তথ্যও রাখা হয় না। বইয়ের নাম ও প্রচ্ছদের স্বত্ব সায়ক আমান ও তাঁর প্রকাশকদের, এখানে শুধু এই প্রস্তাবের জন্য দেখানো হয়েছে।"
            )}
          </span>
        </p>
        <details className="lg:justify-self-end">
          <summary className="link-u min-h-8 w-fit cursor-pointer lg:ml-auto">{L("Paintings on this site", "এই সাইটের ছবি")}</summary>
          <ul className="mt-2" lang="en">{CREDITS.map((c) => <li key={c}>{c}</li>)}</ul>
          <p className="mt-2">{L("All in the public domain, from Wikimedia Commons, with adjusted colour.", "সবই পাবলিক ডোমেনে, উইকিমিডিয়া কমন্স থেকে নেওয়া, রং কিছুটা বদলানো।")}</p>
        </details>
      </div>
      <p className="sr-only">{pick(SITE.author)}</p>
    </footer>
  );
}
