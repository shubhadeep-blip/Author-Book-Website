import { useRef, useState, type CSSProperties } from "react";
import { ROOMS, inRoom } from "../../site.config";
import { useLang } from "../../i18n";
import { sound } from "../../audio";
import { lit, wear } from "../../ink";
import { put } from "../../motion";
import { winPx } from "../../stageState";
import { PINNED_SCENE, useScrub, useStill } from "../../components/Reveal";
import type { Genres } from "../Rooms";
import { Entry, TITLE, useCount } from "./shared";

const LAST = ROOMS.length - 1;

/**
 * 2: a magazine, a page to each genre. The name stands at the head of its page and the books on the
 * foot of it. Each page slides up over the one before, which gives way a little and darkens.
 */
export default function Pages({ light, onBook, onGo }: Genres) {
  const { L, pick, num } = useLang();
  const still = useStill(), night = light === "night";
  const count = useCount();
  const wrap = useRef<HTMLElement>(null), pages = useRef<(HTMLElement | null)[]>([]);
  const [at, setAt] = useState(0), seen = useRef(0);
  useScrub(wrap, PINNED_SCENE, (p) => {
    const t = p * LAST;
    pages.current.forEach((el, n) => {
      const gone = still ? 0 : Math.min(1, Math.max(0, t - n));
      put(el?.firstElementChild as HTMLElement, "translate", gone ? `0 ${(gone * -9).toFixed(2)}svh` : "none");
      put(el?.lastElementChild as HTMLElement, "opacity", (gone * 0.5).toFixed(3));
    });
    const now = Math.min(LAST, Math.round(t));
    if (now !== seen.current) sound.gloss(now - seen.current);
    seen.current = now;
    setAt(now);
  });
  // the keyboard can step back to a book that a later page lies over: its own page comes back to the top
  const reach = (n: number, book: Element) => {
    const over = pages.current[n + 1];
    if (still || !over || !wrap.current || !book.matches(":focus-visible") || over.getBoundingClientRect().top >= book.getBoundingClientRect().bottom) return;
    onGo(wrap.current.getBoundingClientRect().top + window.scrollY + n * winPx());
  };
  return (
    <section ref={wrap} id="rooms" data-ground={`room:${ROOMS[at].id}`} className="genre-pages" data-still={still || undefined} data-block aria-label={pick(TITLE)}>
      {ROOMS.map((r, n) => {
        const books = inRoom(r.id);
        return (
          <article key={r.id} ref={(el) => { pages.current[n] = el; }} onFocus={(e) => reach(n, e.target)} className="genre-page" data-books={books.length} style={{ ...wear(lit(r, night)), "--n": books.length } as CSSProperties}>
            <div className="genre-in">
              <h2 className="lettering genre-name" style={{ "--in": /^T/.test(r.name.en) ? 0.024 : undefined } as CSSProperties}>{pick(r.name)}</h2>
              <p className="genre-folio bar">{L(`Genre ${n + 1} of ${ROOMS.length}`, `${num(ROOMS.length)}টি ধরনের মধ্যে ${num(n + 1)}`)}</p>
              <div className="genre-words">
                <p className="turns-hook">{pick(r.about)}</p>
                <p className="label">{count(books.length)}</p>
              </div>
              <div className="genre-books">{books.map((b) => <Entry key={b.slug} book={b} onBook={onBook} />)}</div>
            </div>
            <i className="genre-shade" />
          </article>
        );
      })}
    </section>
  );
}
