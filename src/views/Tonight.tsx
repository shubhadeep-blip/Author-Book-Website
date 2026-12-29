import { useEffect, type CSSProperties } from "react";
import { sound } from "../audio";
import { isOnAir, useClock } from "../clock";
import { useLang } from "../i18n";
import { Lines } from "../components/Reveal";
import Hours from "../sections/Hours";
import { Night, Reminder, Star, headline } from "../sections/Tonight";

const OPEN = { "--open": 1, "--said": 1 } as CSSProperties; // the window, as the home page leaves it

/** A reading page and nothing else. The story is his to choose, so its place is left empty and says so. */
export default function Tonight({ onBack }: { onBack: () => void }) {
  const { lang, L } = useLang();
  const air = useClock(isOnAir);
  useEffect(() => { sound.night(0.8); return () => sound.night(0); }, []);
  return (
    <main className="view" data-block>
      <section key={String(air)} className={`stage tonight fade !relative ${air ? "tale-top" : ""}`} style={OPEN} data-said>
        <Night />
        <div className="tonight-title">
          <Star />
          <Lines as="h1" lines={air ? [L("Tonight’s story", "আজ রাতের গল্প")] : headline(false, lang)} />
        </div>
        <div className="tonight-words">
          {air ? <p className="lead">{L("Free to read until 5 in the morning, Kolkata time.", "বিনামূল্যে পড়া যাবে ভোর পাঁচটা পর্যন্ত, কলকাতার সময়ে।")}</p> : (
            <>
              <p className="lead">{L("It opens on this page at 10, and anyone can read it. No sign-up, and nothing to pay.", "রাত দশটায় এই পাতাতেই খুলবে, যে কেউ পড়তে পারবেন। নাম লেখাতে হয় না, টাকাও লাগে না।")}</p>
              <Hours />
              <Reminder id="page-email" />
            </>
          )}
        </div>
      </section>
      {air && (
        <>
          <article className="tale reading">
            <p>{L("Your story goes here.", "আপনার গল্প এখানে বসবে।")}</p>
            <p className="mt-6">{L(
              "Sayak, this page is yours. Pick one story each month. It opens to everyone at ten, with nothing to sign up for, and closes at five. This is the size and spacing it would be read in.",
              "সায়ক, এই পাতাটা আপনার। মাসে একটা গল্প বেছে দেবেন। রাত দশটায় সবার জন্য খুলবে, নাম লেখানোর ঝামেলা নেই, বন্ধ হবে ভোর পাঁচটায়। পাঠক এই মাপে, এই ফাঁকেই পড়বেন।"
            )}</p>
            <div className="tale-gap" aria-hidden>{[100, 96, 100, 92, 100, 58].map((w, i) => <span key={i} style={{ width: `${w}%` }} />)}</div>
            <p className="mt-14">{L("After the last line comes the book the story leads to.", "শেষ লাইনের পরে থাকবে সেই বই, যেখানে গল্পটা নিয়ে যায়।")}</p>
          </article>
          <div className="tale-end"><button className="pill" onClick={onBack}>{L("Back to the books", "বইয়ের কাছে ফিরুন")}</button></div>
        </>
      )}
    </main>
  );
}

export function NotFound({ onBack }: { onBack: () => void }) {
  const { lang, L } = useLang();
  return (
    <main className="view lost">
      <div className="[--shut:0]"><Star /></div>
      <Lines as="h1" lines={lang === "bn" ? ["এই পাতাটা", "নেই।"] : ["This page", "doesn’t exist."]} />
      <p className="lead">{L("The link may be missing a letter.", "লিঙ্কে হয়তো একটা অক্ষর বাদ পড়েছে।")}</p>
      <button className="pill pill-ink" onClick={onBack}>{L("Back to the books", "বইয়ের কাছে ফিরুন")}</button>
    </main>
  );
}
