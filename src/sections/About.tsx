import { useLayoutEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { BOOKS, type Book } from "../site.config";
import { useLang } from "../i18n";
import { Cover } from "../components/Paper";
import { smoother } from "../motion";
import { Lines, PINNED_SCENE, Passage, useScrub } from "../components/Reveal";

const FIRST = Math.min(...BOOKS.map((b) => b.year)), LATEST = Math.max(...BOOKS.map((b) => b.year));
const YEARS: { year: number; books: Book[] }[] = Array.from({ length: LATEST - FIRST + 1 }, (_, i) => ({ year: FIRST + i, books: BOOKS.filter((b) => b.year === FIRST + i) })).filter(({ books }) => books.length);
const LAST_YEAR = YEARS.length - 1;

/** Who he is, read at the pace of the page; then his years, one after another, passing sideways. */
export default function About({ onBook, onGo }: { onBook: (slug: string) => void; onGo: (y: number) => void }) {
  const { lang, L } = useLang();
  return (
    <>
      <section id="about" data-ground="about" className="sec about !pb-0" data-block>
        <Lines lines={lang === "bn" ? ["ওঁর", "কথা"] : ["About", "him"]} />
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

/** Scrolling down moves along the years. Each year's covers come in ahead of its number, one after another. */
function Years({ onBook, onGo }: { onBook: (slug: string) => void; onGo: (y: number) => void }) {
  const { L, pick, num } = useLang();
  const still = useReducedMotion();
  const wrap = useRef<HTMLElement>(null), track = useRef<HTMLOListElement>(null);
  const col = useRef(0);
  const place = useRef((_: number) => {});
  place.current = (p) => {
    const el = track.current;
    if (!el || still) return;
    const x = p * LAST_YEAR, w = col.current;
    el.style.transform = `translate3d(${(-x * w).toFixed(1)}px, 0, 0)`;
    [...el.children].forEach((li, i) => {
      const d = i - x, far = Math.abs(d);
      // one year at a time: the one you are on stands alone, and no number is ever cut off by an edge.
      // A faded year stays in the tab order, and tabbing to it brings the page to it; it takes no
      // presses meanwhile, so nothing invisible can be clicked.
      const near = 1 - smoother(0.12, 0.62, far);
      const el = li as HTMLElement;
      el.style.opacity = near.toFixed(3);
      el.style.pointerEvents = near < 0.4 ? "none" : "auto";
      el.style.visibility = far * w > window.innerWidth * 0.5 + w * 1.4 ? "hidden" : "visible";
      li.querySelectorAll<HTMLElement>("[data-part]").forEach((part) => {
        const k = Number(part.dataset.part); // the number trails, the covers run ahead
        part.style.transform = `translate3d(${(d * w * (k < 0 ? -0.24 : 0.1 + 0.13 * k)).toFixed(1)}px, 0, 0)`;
      });
    });
  };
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
    <section ref={wrap} id="years" data-ground="about" className="relative z-30" data-stops={still ? undefined : YEARS.length} data-block aria-label={L("His books by year", "সাল ধরে ওঁর বই")}>
      <div className={still ? "sec" : "stage years"}>
        <ol ref={track} className={still ? "years-still" : "years-track"}>
          {YEARS.map(({ year, books }, i) => (
            <li key={year}>
              <p data-part="-1" className="years-number">{num(year)}</p>
              <div className="years-books">
                {books.map((b, j) => (
                  <button
                    key={b.slug} data-part={j} data-low={j % 2 === 1 || undefined} onClick={() => onBook(b.slug)} aria-label={`${pick(b.title)}, ${num(year)}`}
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
