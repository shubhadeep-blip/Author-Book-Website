import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { Select as Choice } from "radix-ui";
import { bookBySlug, canSell } from "../site.config";
import { useLang, type Bi } from "../i18n";
import { EASE_OUT } from "../providers";
import { Buy, LitCover } from "../components/Paper";
import { Lines, usePart } from "../components/Reveal";
import { Select, SelectContent, SelectItem } from "../components/ui/select";

type Size = "novel" | "story" | "page";
const SIZES: { id: Size; name: Bi }[] = [
  { id: "novel", name: { en: "a whole novel", bn: "আস্ত একটা উপন্যাসের" } },
  { id: "story", name: { en: "one story tonight", bn: "আজ রাতে একটা গল্পের" } },
  { id: "page", name: { en: "just a page or two", bn: "শুধু দু-এক পাতার" } },
];
type Mood = "fear" | "puzzle" | "away" | "heart";
const MOODS: { id: Mood; name: Bi; story: string; novel: string }[] = [
  { id: "fear", name: { en: "scared", bn: "ভয় পেতে" }, story: "noyti-raktakto-rabibar", novel: "hawar-raat" },
  { id: "puzzle", name: { en: "puzzled", bn: "ধাঁধায় পড়তে" }, story: "ghumatechhe", novel: "tar-chokher-taray" },
  { id: "away", name: { en: "somewhere else", bn: "অন্য কোথাও যেতে" }, story: "mrito-pechader-gaan", novel: "ghumghat" },
  { id: "heart", name: { en: "a little heartbroken", bn: "একটু মন ভাঙতে" }, story: "bhalobesechhilo-jara", novel: "bhasanbari" },
];

/** Where to start: one sentence with two words to choose, each from a short list that can be seen
    whole. It parts around the book it leads to. */
export default function Start({ onBook }: { onBook: (slug: string) => void }) {
  const { lang, L, pick } = useLang();
  const wrap = useRef<HTMLElement>(null), spread = useRef<HTMLDivElement>(null);
  usePart(wrap, spread);
  const [size, setSize] = useState<Size>("novel"), [mood, setMood] = useState<Mood>("fear");
  const feel = MOODS.find((m) => m.id === mood)!;
  const b = bookBySlug(size === "page" ? "sayaknama" : feel[size]);
  /** A word that opens the list it is chosen from. Its comma or full stop goes with it. */
  const word = <T extends string>(all: { id: T; name: Bi }[], now: T, set: (v: T) => void, stop: string, label: string) => {
    const said = pick(all.find((x) => x.id === now)!.name);
    return (
      <Select value={now} onValueChange={(v) => set(v as T)}>
        <Choice.Trigger className="turn" aria-label={`${label}: ${said}`}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={now} initial={{ y: "60%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-60%", opacity: 0 }} transition={{ duration: 0.45, ease: EASE_OUT }}>
              <span className="turn-word">{said}</span>{stop}
            </motion.span>
          </AnimatePresence>
          <ChevronDown className="turn-mark" strokeWidth={1.75} aria-hidden />
        </Choice.Trigger>
        <SelectContent align="center" position="popper" sideOffset={8}>
          {all.map((x) => <SelectItem key={x.id} value={x.id}>{pick(x.name)}</SelectItem>)}
        </SelectContent>
      </Select>
    );
  };
  return (
    <section ref={wrap} id="start" data-ground="start" className="sec one" data-block>
      <div className="start-head">
        <Lines className="side-title" lines={[L("Not sure where to start?", "কোথা থেকে শুরু করবেন?")]} />
        <p className="lead">{L("Choose the underlined words, and we’ll pick a book for you.", "দাগ দেওয়া কথাগুলো বেছে নিন, আমরা একটা বই বলে দেব।")}</p>
      </div>
      <div ref={spread} className="around">
        <p className="sentence" lang={lang}>{L("I have time for", "হাতে সময় আছে")} <span className="held">{word(SIZES, size, setSize, ",", L("Time", "সময়"))}</span></p>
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
        <p className="sentence" lang={lang}>
          {size === "page" ? L("and that will do.", "আর সেটুকুই যথেষ্ট।") : <>{L("and I’d like to be", "আর আমি চাই")} <span className="held">{word(MOODS, mood, setMood, L(".", "।"), L("Mood", "মেজাজ"))}</span></>}
        </p>
        <div className="around-foot">
          <div key={b.slug} className="swap caption" role="status">
            <p className="title-2">{pick(b.title)}</p>
            <p className="hook">{pick(b.hook)}</p>
            <div><Buy price={canSell(b) ? b.listPrice : undefined} label={L("See the book", "বইটা দেখুন")} onClick={() => onBook(b.slug)} /></div>
          </div>
        </div>
      </div>
    </section>
  );
}
