import { useState } from "react";
import { SITE } from "../../site.config";
import { CREDITS } from "../../scenes";
import { useLang } from "../../i18n";
import Modal from "../../components/Modal";
import { Cross } from "../../components/Icons";

/** What the letter is, whichever way it is asked for. */
export function useLetter() {
  const { L } = useLang();
  return {
    label: L("Get an email when a new book is out.", "নতুন বই এলে ইমেলে খবর নিন।"),
    button: L("Notify me", "খবর দিন"),
    done: L("Done. We’ll email you when a new book is out.", "হয়ে গেছে। নতুন বই এলেই জানাব।"),
  };
}

/** What this site is, in one paragraph. Every version of the last page says it. */
export function Concept() {
  const { L } = useLang();
  return <p><span className="concept">{L("Concept, not an official site.", "এটি একটি খসড়া, অফিসিয়াল ওয়েবসাইট নয়।")}</span>{" "}{L(
    "It takes no money and keeps no personal details. Titles and covers belong to Sayak Aman and his publishers, and the photograph to whoever took it. All are shown only for this proposal.",
    "এখানে টাকা নেওয়া হয় না, ব্যক্তিগত তথ্যও রাখা হয় না। বইয়ের নাম ও প্রচ্ছদের স্বত্ব সায়ক আমান ও তাঁর প্রকাশকদের, তাঁর ছবির স্বত্ব আলোকচিত্রীর। এখানে শুধু এই প্রস্তাবের জন্য দেখানো হয়েছে।"
  )}</p>;
}

/** Where to hear him. Among the links of a phone there is room for one word. */
export function Station() {
  const { L } = useLang();
  const name = L("Midnight Horror Station on YouTube", "ইউটিউবে মিডনাইট হরর স্টেশন");
  return <a className="act" href={SITE.youtube} target="_blank" rel="noreferrer" aria-label={name}><span className="long">{name}</span><span className="short">{L("YouTube", "ইউটিউব")}</span></a>;
}

/** Whose paintings these are, on a sheet of their own: a list this long would push the page about. */
export function Paintings() {
  const { L } = useLang();
  const [open, setOpen] = useState(false);
  const name = L("Paintings on this site", "এই সাইটের ছবি");
  return (
    <>
      <button className="act" onClick={() => setOpen(true)} aria-haspopup="dialog">{name}</button>
      {open && (
        <Modal label={name} onClose={() => setOpen(false)} className="paintings">
          <div className="paintings-head">
            <h2 className="title-1">{name}</h2>
            <button className="round" onClick={() => setOpen(false)} aria-label={L("Close", "বন্ধ")}><Cross /></button>
          </div>
          <p>{L("All in the public domain, from Wikimedia Commons. Behind a book, each is printed in that book’s colours.", "সবই পাবলিক ডোমেনে, উইকিমিডিয়া কমন্স থেকে নেওয়া। বইয়ের পিছনে প্রতিটি সেই বইয়ের রঙে ছাপা।")}</p>
          <ul lang="en" className="label">{CREDITS.map((c) => <li key={c}>{c}</li>)}</ul>
        </Modal>
      )}
    </>
  );
}

/** The small print, in one row: what this site is, where to hear him, and whose paintings these are. */
export function Notes({ className }: { className: string }) {
  return <div className={`${className} label`}><Concept /><Station /><Paintings /></div>;
}
