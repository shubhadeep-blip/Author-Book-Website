import { useRef } from "react";
import { useReducedMotion } from "motion/react";
import staircase from "../assets/scenes/staircase.webp"; // here it hangs in its own colours
import { smoother } from "../motion";
import { useLang } from "../i18n";
import { Lines, usePart, useScrub } from "../components/Reveal";

const BEHIND = "noyti-raktakto-rabibar"; // the book it hangs behind

/** One of the paintings from behind the books, whole and in its own colours. A pause: it opens
    from its middle as it is scrolled up to, and its name stands beside it. */
export default function Plate({ onBook }: { onBook: (slug: string) => void }) {
  const { lang, L } = useLang();
  const still = useReducedMotion();
  const wrap = useRef<HTMLElement>(null), art = useRef<HTMLDivElement>(null), spread = useRef<HTMLDivElement>(null);
  usePart(wrap, spread);
  useScrub(wrap, ["start 0.9", "start 0.05"], (p) => art.current?.style.setProperty("--shut", (still ? 0 : 1 - smoother(0, 1, p)).toFixed(4)));
  return (
    <section ref={wrap} id="plate" data-ground="plate" className="sec one" data-block>
      <div ref={spread} className="around plate">
        <Lines className="side-title" lines={lang === "bn" ? ["সিঁড়িতে", "দেখা"] : ["Meeting", "at the", "Staircase"]} />
        <div ref={art} className="plate-art">
          <img src={staircase} width={1400} height={1892} alt={L("Two veiled figures meet at the top of a dark stair, in front of a lit archway.", "আলো-আসা খিলানের সামনে, অন্ধকার সিঁড়ির মাথায় ঘোমটা দেওয়া দু’জন মুখোমুখি।")} loading="lazy" draggable={false} />
        </div>
        <div className="plate-words">
          <p className="lead">{L(
            "Painted by Gaganendranath Tagore. Every book here stands in front of a picture by him or his brother Abanindranath, printed in that book’s colours.",
            "গগনেন্দ্রনাথ ঠাকুরের আঁকা। এখানে প্রতিটি বইয়ের পিছনে তাঁর বা তাঁর ভাই অবনীন্দ্রনাথের একটা ছবি, সেই বইয়ের রঙে ছাপা।"
          )}</p>
          <button className="link-u bar min-h-11" onClick={() => onBook(BEHIND)}>{L("See it behind its book", "বইয়ের পিছনে দেখুন")}</button>
        </div>
      </div>
    </section>
  );
}
