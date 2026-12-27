import { useLang } from "../i18n";
import { Lines, Passage } from "../components/Reveal";
import Years from "./Years";

/** Who he is, read at the pace of the page; then his years, one after another. */
export default function About({ onBook, onGo }: { onBook: (slug: string) => void; onGo: (y: number) => void }) {
  const { lang, L } = useLang();
  return (
    <>
      <section id="about" data-ground="about" className="sec about !pb-0" data-block>
        <Lines className="side-title" lines={lang === "bn" ? ["লেখক", "পরিচিতি"] : ["About", "Sayak"]} />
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
