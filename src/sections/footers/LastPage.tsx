import { useRef } from "react";
import { SITE } from "../../site.config";
import { useLang } from "../../i18n";
import { put } from "../../motion";
import { EmailForm } from "../../components/Chrome";
import { useScrub, useStill } from "../../components/Reveal";
import { useLetter } from "./shared";

/** A printer’s flower: the lamp of this site, cut small. */
const Flower = () => (
  <svg className="leaf-flower" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M18 9h12l6 15H12Z" /><path d="M24 24v14M17.5 38h13M29.5 24v6" /><circle cx="29.5" cy="31.5" r="1.1" fill="currentColor" />
  </svg>
);

/** The last two pages of a book lying open: how it was made on the left, and the end on the right. */
export default function LastPage() {
  const { L, pick } = useLang();
  const ref = useRef<HTMLDivElement>(null), leaf = useRef<HTMLDivElement>(null), still = useStill();
  // the last leaf comes down as the page is reached
  useScrub(ref, ["start end", "center 0.56"], (p) => {
    const el = leaf.current;
    if (!el) return;
    const up = still || window.innerWidth < 900 ? 0 : (1 - p) ** 1.6;
    put(el, "transform", up > 0.002 ? `rotateY(${(-58 * up).toFixed(2)}deg)` : "none");
    put(el, "--up", up.toFixed(3));
  });
  return (
    <div ref={ref} className="last-pages">
      <div className="leaf leaf-left">
        <Flower />
        <p className="title-3">{pick(SITE.author)}</p>
        <p className="leaf-made">{L(
          "These pages are set in Geist and Anek Bangla. The paintings are by Gaganendranath and Abanindranath Tagore, and belong to everyone now. After ten at night in Kolkata, the light goes down.",
          "এই পাতাগুলো অনেক বাংলা আর গাইস্ট হরফে সাজানো। ছবিগুলো গগনেন্দ্রনাথ ও অবনীন্দ্রনাথ ঠাকুরের, এখন সবার। কলকাতায় রাত দশটা বাজলে আলো কমে আসে।"
        )}</p>
      </div>
      <div ref={leaf} className="leaf leaf-right">
        <p className="title-0">{L("The end", "সমাপ্ত")}</p>
        <EmailForm id="news" {...useLetter()} />
      </div>
    </div>
  );
}
