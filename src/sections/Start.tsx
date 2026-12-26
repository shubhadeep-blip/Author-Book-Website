import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { bookBySlug, canSell } from "../site.config";
import { useLang, type Bi } from "../i18n";
import { EASE_OUT } from "../providers";
import { Buy, LitCover } from "../components/Paper";
import { usePart } from "../components/Reveal";

type Size = "novel" | "story" | "page";
const SIZES: { id: Size; name: Bi }[] = [
  { id: "novel", name: { en: "a whole novel", bn: "আস্ত একটা উপন্যাসের" } },
  { id: "story", name: { en: "one story tonight", bn: "আজ রাতে একটা গল্পের" } },
  { id: "page", name: { en: "just a page or two", bn: "শুধু দু-এক পাতার" } },
];
const MOODS: { id: string; name: Bi; story: string; novel: string }[] = [
  { id: "fear", name: { en: "frightened", bn: "ভয় পেতে" }, story: "noyti-raktakto-rabibar", novel: "hawar-raat" },
  { id: "puzzle", name: { en: "puzzled", bn: "ধাঁধায় পড়তে" }, story: "ghumatechhe", novel: "tar-chokher-taray" },
  { id: "away", name: { en: "somewhere else", bn: "অন্য কোথাও যেতে" }, story: "mrito-pechader-gaan", novel: "ghumghat" },
  { id: "heart", name: { en: "a little heartbroken", bn: "একটু মন ভাঙতে" }, story: "bhalobesechhilo-jara", novel: "bhasanbari" },
];

/** Where to start: one sentence with two words to change. It parts around the book it leads to. */
export default function Start({ onBook }: { onBook: (slug: string) => void }) {
  const { L, pick } = useLang();
  const wrap = useRef<HTMLElement>(null), spread = useRef<HTMLDivElement>(null);
  usePart(wrap, spread);
  const [size, setSize] = useState(0), [mood, setMood] = useState(0);
  const long = SIZES[size].id, feel = MOODS[mood];
  const b = bookBySlug(long === "page" ? "sayaknama" : feel[long]);
  /** A word that turns to the next choice. Its comma or full stop goes with it. */
  const turn = (word: Bi, stop: string, next: () => void, label: string) => (
    <button className="turn" onClick={next} aria-label={`${label}: ${pick(word)}. ${L("Change", "বদলান")}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={word.en} initial={{ y: "70%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-70%", opacity: 0 }} transition={{ duration: 0.5, ease: EASE_OUT }}>
          <span className="turn-word">{pick(word)}</span>{stop}
        </motion.span>
      </AnimatePresence>
    </button>
  );
  const sizes = turn(SIZES[size].name, ",", () => setSize((v) => (v + 1) % SIZES.length), L("Time", "সময়"));
  const moods = turn(feel.name, L(".", "।"), () => setMood((v) => (v + 1) % MOODS.length), L("Mood", "মেজাজ"));
  return (
    <section ref={wrap} id="start" data-ground="start" className="sec one" data-block>
      <h2 className="sr-only">{L("Where to start", "কোথা থেকে শুরু করবেন")}</h2>
      <div ref={spread} className="around">
        <p className="sentence">{L("I have time for ", "হাতে সময় আছে ")}<span className="held">{sizes}</span></p>
        <div className="start-book">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.button
              key={b.slug} className="block w-full" onClick={() => onBook(b.slug)} aria-label={pick(b.title)}
              initial={{ y: 90, opacity: 0, rotateY: 34 }} animate={{ y: 0, opacity: 1, rotateY: 0 }} exit={{ y: -70, opacity: 0, rotateY: -24 }}
              transition={{ duration: 0.8, ease: EASE_OUT }}
            >
              <LitCover book={b} />
            </motion.button>
          </AnimatePresence>
        </div>
        <p className="sentence">
          {long === "page" ? L("and that will do.", "আর সেটুকুই যথেষ্ট।") : <>{L("and I’d like to be ", "আর আমি চাই ")}<span className="held">{moods}</span></>}
        </p>
        <div className="around-foot">
          <div key={b.slug} className="swap caption" role="status">
            <p className="title-2">{pick(b.title)}</p>
            <p className="hook">{pick(b.hook)}</p>
            <div><Buy price={canSell(b) ? b.listPrice : undefined} label={L("See the book", "বইটা দেখুন")} onClick={() => onBook(b.slug)} /></div>
          </div>
          <p className="label">{L("Choose an underlined word to change it.", "দাগ দেওয়া কথায় টিপলে বদলে যাবে।")}</p>
        </div>
      </div>
    </section>
  );
}
