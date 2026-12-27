import { SITE } from "../../site.config";
import { CREDITS } from "../../scenes";
import { useLang } from "../../i18n";

/** What the letter is, whichever way it is asked for. */
export function useLetter() {
  const { L } = useLang();
  return {
    label: L("A letter when there’s a new book. Not before.", "নতুন বই এলে একটা চিঠি। তার আগে নয়।"),
    button: L("Write to me", "আমাকে লিখবেন"),
    done: L("Done. You’ll hear from us when there’s a book.", "হয়ে গেছে। বই এলেই জানাব।"),
  };
}

/** The small print, in one row: what this site is, whose paintings these are, and where to hear him. */
export function Notes({ className }: { className: string }) {
  const { L } = useLang();
  return (
    <div className={`${className} label`}>
      <p>{L(
        "Concept, not an official site. It takes no money and keeps no personal details. Titles and covers belong to Sayak Aman and his publishers, and his photograph to whoever took it. They are shown here only for this proposal.",
        "এটি একটি খসড়া, সরকারি ওয়েবসাইট নয়। এখানে টাকা নেওয়া হয় না, ব্যক্তিগত তথ্যও রাখা হয় না। বইয়ের নাম ও প্রচ্ছদের স্বত্ব সায়ক আমান ও তাঁর প্রকাশকদের, তাঁর ছবির স্বত্ব আলোকচিত্রীর। এখানে শুধু এই প্রস্তাবের জন্য দেখানো হয়েছে।"
      )}</p>
      <details className="foot-paintings">
        <summary className="link-u min-h-11 w-fit cursor-pointer content-center">{L("Paintings on this site", "এই সাইটের ছবি")}</summary>
        <ul lang="en">{CREDITS.map((c) => <li key={c}>{c}</li>)}</ul>
        <p>{L("All in the public domain, from Wikimedia Commons. Behind a book, each is printed in that book’s colours.", "সবই পাবলিক ডোমেনে, উইকিমিডিয়া কমন্স থেকে নেওয়া। বইয়ের পিছনে প্রতিটি সেই বইয়ের রঙে ছাপা।")}</p>
      </details>
      <a className="link-u inline-flex min-h-11 w-fit items-center" href={SITE.youtube} target="_blank" rel="noreferrer">{L("Midnight Horror Station on YouTube", "ইউটিউবে মিডনাইট হরর স্টেশন")}</a>
    </div>
  );
}
