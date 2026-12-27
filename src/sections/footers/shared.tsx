import { SITE } from "../../site.config";
import { CREDITS } from "../../scenes";
import { useLang } from "../../i18n";

/** What the letter is, whichever way it is asked for. */
export function useLetter() {
  const { L } = useLang();
  return {
    label: L("Get an email when a new book is out.", "নতুন বই এলে ইমেলে খবর নিন।"),
    button: L("Notify me", "খবর দিন"),
    done: L("Done. We’ll email you when a new book is out.", "হয়ে গেছে। নতুন বই এলেই জানাব।"),
  };
}

/** The small print, in one row: what this site is, whose paintings these are, and where to hear him. */
export function Notes({ className }: { className: string }) {
  const { L } = useLang();
  return (
    <div className={`${className} label`}>
      <p>{L(
        "Concept, not an official site. It takes no money and keeps no personal details. Titles and covers belong to Sayak Aman and his publishers, and the photograph to whoever took it. All are shown only for this proposal.",
        "এটি একটি খসড়া, অফিসিয়াল ওয়েবসাইট নয়। এখানে টাকা নেওয়া হয় না, ব্যক্তিগত তথ্যও রাখা হয় না। বইয়ের নাম ও প্রচ্ছদের স্বত্ব সায়ক আমান ও তাঁর প্রকাশকদের, তাঁর ছবির স্বত্ব আলোকচিত্রীর। এখানে শুধু এই প্রস্তাবের জন্য দেখানো হয়েছে।"
      )}</p>
      <a className="act w-fit" href={SITE.youtube} target="_blank" rel="noreferrer">{L("Midnight Horror Station on YouTube", "ইউটিউবে মিডনাইট হরর স্টেশন")}</a>
      <details className="foot-paintings">
        <summary className="act w-fit cursor-pointer">{L("Paintings on this site", "এই সাইটের ছবি")}</summary>
        <ul lang="en">{CREDITS.map((c) => <li key={c}>{c}</li>)}</ul>
        <p>{L("All in the public domain, from Wikimedia Commons. Behind a book, each is printed in that book’s colours.", "সবই পাবলিক ডোমেনে, উইকিমিডিয়া কমন্স থেকে নেওয়া। বইয়ের পিছনে প্রতিটি সেই বইয়ের রঙে ছাপা।")}</p>
      </details>
    </div>
  );
}
