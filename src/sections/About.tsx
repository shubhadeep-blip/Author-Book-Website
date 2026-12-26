import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { useReducedMotion } from "motion/react";
import { BOOKS, type Book } from "../site.config";
import { digits, useLang } from "../i18n";
import { Cover, lightAt } from "../components/Paper";
import { put, smoother, turned } from "../motion";
import { Lines, PINNED_SCENE, Passage, useLean, useScrub } from "../components/Reveal";

const FIRST = Math.min(...BOOKS.map((b) => b.year)), LATEST = Math.max(...BOOKS.map((b) => b.year));
const YEARS: { year: number; books: Book[] }[] = Array.from({ length: LATEST - FIRST + 1 }, (_, i) => ({ year: FIRST + i, books: BOOKS.filter((b) => b.year === FIRST + i) })).filter(({ books }) => books.length);
const LAST_YEAR = YEARS.length - 1;
/** Each place of the number is a wheel with only the figures it needs. `turnsAt`: the years at which it moves on to the next. */
const WHEELS = [0, 1, 2, 3].map((place) => {
  const all = YEARS.map(({ year }) => String(year)[place]), figures = [all[0]], turnsAt: number[] = [];
  all.forEach((f, i) => { if (i && f !== all[i - 1]) { figures.push(f); turnsAt.push(i - 1); } });
  return { figures, turnsAt };
});

/** Who he is, read at the pace of the page; then his years, one after another, passing sideways. */
export default function About({ onBook, onGo }: { onBook: (slug: string) => void; onGo: (y: number) => void }) {
  const { lang, L } = useLang();
  return (
    <>
      <section id="about" data-ground="about" className="sec about !pb-0" data-block>
        <Lines className="side-title" lines={lang === "bn" ? ["ওঁর", "কথা"] : ["About", "him"]} />
        <div>
          <Passage key={lang} text={L(
            "Sayak Aman was born in Kolkata in 1992 and trained as an engineer before he gave that up for stories. He co-founded Midnight Horror Station, the Bengali audio series, and his work has been adapted for Sunday Suspense and Goppo Mir-\u2060er Thek. He has written more than a dozen books of horror, mystery, fantasy, love, and things that happened\u00a0to\u00a0him.",
            "সায়ক আমানের জন্ম ১৯৯২ সালে, কলকাতায়। ইঞ্জিনিয়ারিং পড়েছিলেন, পরে সে সব ছেড়ে গল্পে চলে আসেন। বাংলা অডিও সিরিজ মিডনাইট হরর স্টেশনের তিনি সহ-প্রতিষ্ঠাতা। তাঁর গল্প শোনা গেছে সানডে সাসপেন্স আর গপ্পো মীরের ঠেকে। ভয়, রহস্য, রূপকথা, প্রেম আর নিজের জীবনের নানা ঘটনা নিয়ে এক ডজনেরও বেশি বই লিখেছেন।"
          )} />
        </div>
      </section>
      <Years onBook={onBook} onGo={onGo} />
    </>
  );
}

/** Scrolling down moves along the years: the number turns like the counter of an old radio, and each year's covers pass under it. */
function Years({ onBook, onGo }: { onBook: (slug: string) => void; onGo: (y: number) => void }) {
  const { lang, L, pick, num } = useLang();
  const still = useReducedMotion();
  const wrap = useRef<HTMLElement>(null), track = useRef<HTMLOListElement>(null), wheels = useRef<(HTMLSpanElement | null)[]>([]);
  const col = useRef(0);
  const place = useRef((_: number) => {});
  place.current = (p) => {
    const el = track.current;
    if (!el || still) return;
    const t = p * LAST_YEAR, i0 = Math.min(LAST_YEAR - 1, Math.floor(t)), r = t - i0, w = col.current;
    const x = i0 + 0.18 * r + 0.82 * turned(r); // it lingers on a year, and moves on in between
    put(el, "transform", `translate3d(${(-x * w).toFixed(1)}px, 0, 0)`);
    // the number clicks over by itself, halfway: wherever the page stops, it shows a whole year
    WHEELS.forEach(({ turnsAt }, i) => put(wheels.current[i], "transform", `translate3d(0, ${(-1.1 * turnsAt.filter((at) => x - at >= 0.5).length).toFixed(1)}em, 0)`));
    ([...el.children] as HTMLElement[]).forEach((li, i) => {
      const d = i - x, far = Math.abs(d), out = far > 1.15;
      // one year at a time: the one you are on stands alone. A faded one stays in the tab order, and
      // tabbing to it brings the page to it; meanwhile it takes no presses.
      const near = 1 - smoother(0.3, 0.86, far);
      put(li, "visibility", out ? "hidden" : "visible");
      put(li, "opacity", near.toFixed(3));
      put(li, "pointerEvents", near < 0.4 ? "none" : "auto");
      if (out) return;
      li.querySelectorAll<HTMLElement>("[data-part]").forEach((part) => {
        const k = Number(part.dataset.part); // each cover a little ahead of the one before
        put(part, "transform", `translate3d(${(d * w * (0.06 + 0.12 * k)).toFixed(1)}px, 0, 0)`);
      });
      lightAt(li, 0.5 - d * 0.5);
    });
  };
  useLean(track);
  useScrub(wrap, PINNED_SCENE, (p) => place.current(p));
  useLayoutEffect(() => {
    if (still) return;
    const measure = () => {
      col.current = (track.current!.firstElementChild as HTMLElement).offsetWidth;
      wrap.current!.style.height = `calc(100svh + ${Math.round(col.current * LAST_YEAR)}px)`;
    };
    measure();
    const see = new ResizeObserver(measure);
    see.observe(track.current!.firstElementChild!);
    return () => see.disconnect();
  }, [still]);
  const go = (i: number) => {
    const el = wrap.current!;
    onGo(el.getBoundingClientRect().top + window.scrollY + ((el.offsetHeight - window.innerHeight) * i) / LAST_YEAR);
  };
  return (
    <section ref={wrap} id="years" data-ground="about" className="relative z-30" data-block aria-label={L("His books by year", "সাল ধরে ওঁর বই")}>
      <div className={still ? "sec" : "stage years"}>
        {!still && (
          <p className="years-number years-wheels" aria-hidden>
            {WHEELS.map(({ figures }, i) => <span key={i}><span ref={(el) => { wheels.current[i] = el; }}>{figures.map((f, j) => <span key={j}>{digits(f, lang)}</span>)}</span></span>)}
          </p>
        )}
        <ol ref={track} className={still ? "years-still" : "years-track"}>
          {YEARS.map(({ year, books }, i) => (
            <li key={year}>
              <p className={still ? "years-number" : "sr-only"}>{num(year)}</p>
              <div className="years-books">
                {books.map((b, j) => (
                  <button
                    key={b.slug} data-part={j} style={{ "--way": j % 2 ? -1 : 1 } as CSSProperties} onClick={() => onBook(b.slug)} aria-label={`${pick(b.title)}, ${num(year)}`}
                    onFocus={(e) => { if (!still && e.currentTarget.matches(":focus-visible")) go(i); }}
                  >
                    <Cover book={b} />
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
