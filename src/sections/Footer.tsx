import { useRef } from "react";
import { useReducedMotion } from "motion/react";
import { SITE } from "../site.config";
import { CREDITS } from "../scenes";
import { smoother } from "../motion";
import { useLang } from "../i18n";
import { EmailForm } from "../components/Chrome";
import Lettering from "../components/Lettering";
import { useScrub } from "../components/Reveal";

/** The last page: a letter when there is news, his name as large as it will go, and the small print. */
export default function Footer() {
  const { lang, L, pick } = useLang();
  const still = useReducedMotion();
  const wrap = useRef<HTMLElement>(null), name = useRef<HTMLDivElement>(null);
  useScrub(wrap, ["start end", "end end"], (p) => {
    if (name.current) name.current.style.transform = still ? "" : `translate3d(0, ${((1 - smoother(0.2, 1, p)) * 60).toFixed(2)}%, 0)`;
  });
  return (
    <footer ref={wrap} id="footer" data-ground="footer" className="sec !pb-10" data-block>
      <EmailForm id="news" label={L("A letter when there’s a new book. Not before.", "নতুন বই এলে একটা চিঠি। তার আগে নয়।")} button={L("Write to me", "আমাকে লিখবেন")} done={L("Done. You’ll hear from us when there’s a book.", "হয়ে গেছে। বই এলেই জানাব।")} />
      <div className="footer-name"><div ref={name}><Lettering lang={lang} tall={0.52} text={pick(SITE.author).replace(" ", "\u00a0")} /></div></div>
      <div className="footer-notes label">
        <p>
          {L(
            "Concept, not an official site. It takes no money and keeps no personal details. Titles and covers belong to Sayak Aman and his publishers, and are shown here only for this proposal.",
            "এটি একটি খসড়া, সরকারি ওয়েবসাইট নয়। এখানে টাকা নেওয়া হয় না, ব্যক্তিগত তথ্যও রাখা হয় না। বইয়ের নাম ও প্রচ্ছদের স্বত্ব সায়ক আমান ও তাঁর প্রকাশকদের, এখানে শুধু এই প্রস্তাবের জন্য দেখানো হয়েছে।"
          )}
        </p>
        <details>
          <summary className="link-u min-h-11 w-fit cursor-pointer content-center">{L("Paintings on this site", "এই সাইটের ছবি")}</summary>
          <ul className="mt-2" lang="en">{CREDITS.map((c) => <li key={c}>{c}</li>)}</ul>
          <p className="mt-3">{L("All in the public domain, from Wikimedia Commons. Behind a book, each is printed in that book’s colours.", "সবই পাবলিক ডোমেনে, উইকিমিডিয়া কমন্স থেকে নেওয়া। বইয়ের পিছনে প্রতিটি সেই বইয়ের রঙে ছাপা।")}</p>
        </details>
        <a className="link-u inline-flex min-h-11 items-center" href={SITE.youtube} target="_blank" rel="noreferrer">{L("Midnight Horror Station on YouTube", "ইউটিউবে মিডনাইট হরর স্টেশন")}</a>
      </div>
    </footer>
  );
}
