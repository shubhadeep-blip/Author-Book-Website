import { bookBySlug, canSell, roomById, type Arrange } from "../site.config";
import { DECK, PINNED, SECTION, STOPS } from "../motion";
import { NATIVE } from "../stageState";
import { useLang, type Bi } from "../i18n";
import type { Light } from "../clock";
import type { Dedication } from "../components/DedicationForm";
import type { SectionId } from "../components/Chrome";
import { Buy, Kind, Price } from "../components/Paper";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import Rooms from "../sections/Rooms";
import Start from "../sections/Start";
import Listen from "../sections/Listen";
import TonightTeaser from "../sections/Tonight";
import Signed from "../sections/Signed";
import Set from "../sections/Set";
import About from "../sections/About";
import Footer from "../sections/Footer";

const KINDS: { id: Arrange; name: Bi }[] = [
  { id: "room", name: { en: "By genre", bn: "ধরন অনুযায়ী" } },
  { id: "newest", name: { en: "Newest first", bn: "নতুন আগে" } },
  { id: "length", name: { en: "Shortest first", bn: "ছোট আগে" } },
];

export default function Home({
  selected, order, arrange, onArrange, flat, canUnflat, onFlat, onOpenBook, onViewBook, onShow, onGo, onSection, dedication, onDedication, signed, onSign, onUnsign, setDone, onAddSet, onCart, light, onLight,
}: {
  selected: string;
  order: string[];
  arrange: Arrange;
  onArrange: (k: Arrange) => void;
  flat: boolean; // the shelf as a list
  canUnflat: boolean;
  onFlat: (v: boolean) => void;
  onOpenBook: (slug: string) => void;
  onViewBook: (slug: string) => void;
  onShow: (slug: string) => void; // pick a book out on the shelf
  onGo: (y: number) => void; // glide to a place on the page
  onSection: (id: SectionId) => void;
  light: Light;
  onLight: (l: Light | null) => void;
  dedication: Dedication; // for the signed copy further down
  onDedication: (d: Dedication) => void;
  signed: (slug: string) => number; // signed copies of it in the cart
  onSign: (slug: string) => void;
  onUnsign: (slug: string) => void;
  setDone: boolean; // the horror set is in the cart
  onAddSet: () => void;
  onCart: () => void;
}) {
  const { lang, L, pick } = useLang();
  const b = bookBySlug(selected);

  return (
    <main>
      <h1 className="sr-only">{L("Books by Sayak Aman", "সায়ক আমানের বই")}</h1>
      {/* where a swipe may come to rest: on a poster, on the shelf, and anywhere below it */}
      {NATIVE && STOPS.map((at, i) => <i key={i} className="stop" style={{ top: `${(at * SECTION * 100).toFixed(3)}svh` }} aria-hidden />)}
      {NATIVE && <i className="stop stop-below" style={{ top: `calc(${(STOPS[STOPS.length - 1] * SECTION * 100).toFixed(3)}svh + 2px)` }} aria-hidden />}
      {NATIVE && <i className="stop stop-end" aria-hidden />}
      {/* the scroll length that carries the books, the shelf’s arrival and its rest */}
      <div style={{ height: `calc(${SECTION * PINNED * 100}svh + var(--win))` }}>
      <div ref={(el) => { DECK.pin = el; }} style={{ height: "100svh" }} />

      {/* laid over the shelf; faded and moved together with it by the frame loop */}
      <section
        ref={(el) => { DECK.shelfUI = el; }}
        className="shelf"
        style={{ visibility: "hidden", opacity: 0 }}
        aria-label={L("All the books", "সব বই")}
        data-flat={flat || undefined}
      >
        {flat && <List order={order} onViewBook={onViewBook} />}
        {!flat && (
          <div ref={(el) => { DECK.shelfBar = el; }} className="shelf-bar">
            <div key={selected} className="swap" aria-live="polite">
              <p className="title-2">{pick(b.title)}</p>
              <p className="label mt-1"><Kind of={b} /></p>
            </div>
            <div className="shelf-pair">
              <Buy price={canSell(b) ? b.listPrice : undefined} label={L("See the book", "বইটা দেখুন")} onClick={() => onViewBook(selected)} />
              <button className="act" onClick={() => onOpenBook(selected)}>{L("Look inside", "খুলে দেখুন")}</button>
            </div>
          </div>
        )}
        <div className="shelf-tools bar">
          {canUnflat && <button className="act" onClick={() => onFlat(!flat)}>{flat ? L("Back to the shelf", "তাকে ফিরুন") : L("See as a list", "তালিকায় দেখুন")}</button>}
          <Select value={arrange} onValueChange={(v) => onArrange(v as Arrange)}>
            <SelectTrigger className="ml-auto" aria-label={L("Arrange the shelf", "তাক সাজান")}><SelectValue /></SelectTrigger>
            <SelectContent align="end" side="top" position="popper" sideOffset={2}>
              {KINDS.map((k) => <SelectItem key={k.id} value={k.id}>{pick(k.name)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </section>
      </div>

      <Rooms light={light} onShow={onShow} onBook={onViewBook} onGo={onGo} />
      <Start onBook={onViewBook} />
      <Listen onBook={onViewBook} />
      <TonightTeaser />
      <Signed key={lang} value={dedication} onChange={onDedication} qty={signed("kuashar-phool")} onAdd={onSign} onLess={onUnsign} onOpenBook={onOpenBook} onGo={onGo} />
      <Set done={setDone} onBook={onViewBook} onAdd={onAddSet} onCart={onCart} />
      <About onBook={onViewBook} onGo={onGo} />
      <Footer light={light} onLight={onLight} onSection={onSection} />
    </main>
  );
}

function List({ order, onViewBook }: { order: string[]; onViewBook: (slug: string) => void }) {
  const { lang, L, pick, num } = useLang();
  return (
    <div className="shelf-list rise" data-block>
      {order.map((slug) => {
        const b = bookBySlug(slug);
        return (
          <button key={slug} className="list-row" onClick={() => onViewBook(slug)}>
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-4 max-sm:flex-col"><span lang="bn" className="title-3">{b.title.bn}</span>{lang === "en" && <span className="label">{b.title.en}</span>}</span>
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
