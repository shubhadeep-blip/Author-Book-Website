import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BOOKS, STORIES, bookBySlug, canSell, spellings, type Story } from "../site.config";
import { matches, useLang } from "../i18n";
import { EASE_OUT } from "../providers";
import { Buy, LitCover } from "../components/Paper";
import { EmailForm } from "../components/Chrome";
import { Lines, Roll, usePart } from "../components/Reveal";

/** "2.2M plays" and "22 লক্ষ বার শোনা": the figure, and what it counts. */
const figure = (plays: string) => /^(\S+(?: লক্ষ)?) (.*)$/.exec(plays)?.slice(1) ?? [plays, ""];

/** "Heard it?" on one side with the stories, "Now read it." on the other with what is known of
    them, and the book between the two. The page takes the ink of whichever book has been found. */
export default function Listen({ onBook }: { onBook: (slug: string) => void }) {
  const { lang, L, pick, num } = useLang();
  const wrap = useRef<HTMLElement>(null), spread = useRef<HTMLDivElement>(null);
  usePart(wrap, spread);
  const [q, setQ] = useState("");
  const [chosen, setChosen] = useState("kuashar-phool");
  const names = (s: Story) => [s.title.bn, s.title.en, ...s.alsoSpelled];
  const found = STORIES.filter((s) => matches(q, names(s)));
  // nothing by that name on air, but there may be a book
  const books = q.trim() && !found.length ? BOOKS.filter((b) => matches(q, spellings(b))) : [];
  const story = found.find((s) => s.id === chosen) ?? found[0];
  const slug = story ? story.book : books[0]?.slug ?? null;
  const book = slug ? bookBySlug(slug) : null;

  // the next book comes from the side of the list it was picked on
  const key = `${story?.id ?? "none"}|${slug}`, at = story ? STORIES.indexOf(story) : -1;
  const was = useRef({ key, at, dir: 1 });
  if (was.current.key !== key) was.current = { key, at, dir: at >= was.current.at ? 1 : -1 };
  const { dir } = was.current;
  const [n, what] = story ? figure(pick(story.plays)) : ["", ""];

  return (
    <section ref={wrap} id="listen" data-ground={book ? `book:${book.slug}` : "footer"} className="sec one" data-block>
      <h2 className="sr-only">{L("Heard it? Now read it.", "শুনেছেন? এবার পড়ুন।")}</h2>
      <div ref={spread} className="around listen">
        <div className="listen-list">
          <Lines as="p" mute className="side-title" lines={[L("Heard it?", "শুনেছেন?")]} />
          <p className="lead">{L("Many people know his stories by ear. Find the one you remember.", "ওঁর গল্প অনেকেই কানে শুনে চেনেন। যেটা মনে আছে, খুঁজে নিন।")}</p>
          <div className="find">
            <label htmlFor="heard" className="sr-only">{L("The story you heard", "যে গল্পটা শুনেছেন")}</label>
            <input id="heard" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("Type its name", "নামটা লিখুন")} autoComplete="off" />
          </div>
          {found.map((s) => (
            <button key={s.id} className="story" onClick={() => setChosen(s.id)} aria-pressed={s === story}>
              <span lang={lang} className="title-2">{pick(s.title)}</span>
            </button>
          ))}
        </div>

        <div className="listen-cover">
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.div
              key={slug ?? "none"} custom={dir}
              variants={{ from: (d: number) => ({ y: 120 * d, opacity: 0, rotateZ: 3 * d }), to: (d: number) => ({ y: -120 * d, opacity: 0, rotateZ: -3 * d }) }}
              initial="from" animate={{ y: 0, opacity: 1, rotateZ: 0 }} exit="to" transition={{ duration: 0.75, ease: EASE_OUT }}
            >
              {book ? <button className="block w-full" onClick={() => onBook(book.slug)} aria-label={pick(book.title)}><LitCover book={book} /></button> : <span className="cover cover-blank" />}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="listen-facts">
          <Lines as="p" mute className="side-title" lines={[L("Now read it.", "এবার পড়ুন।")]} />
          <div className="contents" role="status">
          {story && (
            <div>
              <p className="figure"><Roll text={n} /></p>
              <p>{L(`${what} on ${pick(story.show)}`, `${what}, ${pick(story.show)}`)}</p>
            </div>
          )}
          <div key={key} className="swap listen-known">
            {book ? (
              <>
                <p className="lead">{story?.line ? num(pick(story.line)) : L("No recording on this list yet, but there is a book by that name.", "এই তালিকায় এখনও রেকর্ডিং নেই, তবে এই নামে একটা বই আছে।")}</p>
                <Buy price={canSell(book) ? book.listPrice : undefined} label={L("See the book", "বইটা দেখুন")} onClick={() => onBook(book.slug)} />
              </>
            ) : story ? (
              <>
                <p className="lead">{L(`We haven’t confirmed which book ${story.title.en} is in. Leave an email and we’ll tell you.`, `‘${story.title.bn}’ কোন বইয়ে আছে, এখনও নিশ্চিত নয়। ইমেল দিয়ে রাখুন, জানলে জানাব।`)}</p>
                <EmailForm id="story-email" label={L("Your email", "আপনার ইমেল")} quiet button={L("Tell me", "জানাবেন")} done={L("Done. We’ll write when it’s settled.", "হয়ে গেছে। নিশ্চিত হলে লিখব।")} />
              </>
            ) : (
              <p className="lead">{L("Nothing on this frequency. Try part of the title.", "এই ফ্রিকোয়েন্সিতে কিছু নেই। নামের একটা অংশ লিখে দেখুন।")}</p>
            )}
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}
