import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { STORIES, bookBySlug, canSell } from "../site.config";
import { useLang } from "../i18n";
import { sound } from "../audio";
import { EASE_OUT } from "../providers";
import { Buy, LitCover } from "../components/Paper";
import { Lines, Roll, usePart } from "../components/Reveal";

/** "2.2M plays" and "22 লক্ষ বার শোনা": the figure, and what it counts. */
const figure = (plays: string) => /^(\S+(?: লক্ষ)?) (.*)$/.exec(plays)?.slice(1) ?? [plays, ""];
const KNOWN = STORIES.filter((s) => s.book); // a story whose book nobody has confirmed leads nowhere, so it is not offered

/** "Heard it?" on one side with the stories, "Now read it." on the other with what is known of
    them, and the book between the two. The page takes the ink of whichever book has been found. */
export default function Listen({ onBook }: { onBook: (slug: string) => void }) {
  const { lang, L, pick, num } = useLang();
  const wrap = useRef<HTMLElement>(null), spread = useRef<HTMLDivElement>(null);
  usePart(wrap, spread);
  const [{ at, dir }, choose] = useState({ at: 0, dir: 1 }); // the next book comes from the side of the list it was picked on
  const story = KNOWN[at], book = bookBySlug(story.book!), key = `${story.id}|${book.slug}`;
  const [n, what] = figure(pick(story.plays));

  return (
    <section ref={wrap} id="listen" data-ground={`book:${book.slug}`} className="sec one" data-block>
      <h2 className="sr-only">{L("Heard it? Now read it.", "শুনেছেন? এবার পড়ুন।")}</h2>
      <div ref={spread} className="around listen">
        <div className="listen-list">
          <Lines as="p" mute className="side-title" lines={[L("Heard it?", "শুনেছেন?")]} />
          <p className="lead">{L("His stories play on the radio and on YouTube. Pick one you know to see its book.", "ওঁর গল্প রেডিও আর ইউটিউবে শোনা যায়। যেটা চেনেন বেছে নিন, বইটা দেখিয়ে দেব।")}</p>
          <div className="stories" role="group" aria-label={L("Audio stories", "অডিও গল্প")}>
            {KNOWN.map((s, i) => (
              <button key={s.id} className="story" onClick={() => { const dir = i >= at ? 1 : -1; if (i !== at) sound.radio(dir); choose({ at: i, dir }); }} aria-pressed={i === at}>
                <span lang={lang} className="title-2">{pick(s.title)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="listen-cover">
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.div
              key={book.slug} custom={dir}
              variants={{ from: (d: number) => ({ y: 120 * d, opacity: 0, rotateZ: 3 * d }), to: (d: number) => ({ y: -120 * d, opacity: 0, rotateZ: -3 * d }) }}
              initial="from" animate={{ y: 0, opacity: 1, rotateZ: 0 }} exit="to" transition={{ duration: 0.75, ease: EASE_OUT }}
            >
              <button className="block w-full" onClick={() => onBook(book.slug)} aria-label={pick(book.title)}><LitCover book={book} /></button>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="listen-facts">
          <Lines as="p" mute className="side-title" lines={[L("Now read it.", "এবার পড়ুন।")]} />
          <div className="contents" role="status">
            <div key={key} className="swap listen-known">
              <p className="title-2">{pick(book.title)}</p>
              <p className="lead">{num(pick(story.line!))}</p>
              <Buy price={canSell(book) ? book.listPrice : undefined} label={L("See the book", "বইটা দেখুন")} onClick={() => onBook(book.slug)} />
            </div>
            <div className="listen-heard">
              <p className="figure"><Roll text={n} /></p>
              <p className="label">{L(`${what} on ${pick(story.show)}`, `${what}, ${pick(story.show)}`)}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
