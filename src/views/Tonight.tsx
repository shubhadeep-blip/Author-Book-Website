import type { CSSProperties } from "react";
import { isOnAir, useClock } from "../clock";
import { useLang } from "../i18n";
import { Countdown, EmailForm } from "../components/Chrome";
import { Lines } from "../components/Reveal";
import { Night, Star, headline } from "../sections/Tonight";

const OPEN = { "--open": 1, "--said": 1 } as CSSProperties; // the window, as the home page leaves it

/** A reading page and nothing else. The story is his to choose, so its place is left empty and says so. */
export default function Tonight({ onBack }: { onBack: () => void }) {
  const { lang, L } = useLang();
  const air = useClock(isOnAir);
  const back = <button className="link-u bar min-h-11" onClick={onBack}>{L("Back to the books", "বইয়ের কাছে ফিরুন")}</button>;
  return (
    <main className="view" data-block>
      <section key={String(air)} className={`stage tonight fade !relative ${air ? "tale-top" : ""}`} style={OPEN} data-said>
        <Night />
        <div className="tonight-title">
          <Star />
          <Lines as="h1" lines={air ? [L("Tonight’s story", "আজ রাতের গল্প")] : headline(false, lang)} />
        </div>
        <div className="tonight-words">
          {air ? <p className="lead">{L("Open until five in the morning, Kolkata time.", "খোলা ভোর পাঁচটা পর্যন্ত, কলকাতার সময়ে।")}</p> : (
            <>
              <p className="lead">{L("Come back then, or have it sent to you.", "তখন আসুন, নয়তো পাঠিয়ে দেব।")}</p>
              <p className="title-1"><Countdown roll /></p>
              <EmailForm quiet id="page-email" label={L("Your email", "আপনার ইমেল")} button={L("Send it at ten", "দশটায় পাঠান")} done={L("Done. It will reach you at ten tonight.", "হয়ে গেছে। আজ রাত দশটায় পৌঁছে যাবে।")} />
              {back}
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
          <div className="tale-end">{back}</div>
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
      <Lines as="h1" lines={lang === "bn" ? ["এই ফ্রিকোয়েন্সিতে", "কিছু নেই।"] : ["Nothing on", "this frequency."]} />
      <p className="lead">{L("The page may have moved, or the link may be missing a letter.", "পাতাটা হয়তো সরে গেছে, কিংবা লিঙ্কে একটা অক্ষর বাদ পড়েছে।")}</p>
      <button className="pill pill-ink" onClick={onBack}>{L("Back to the books", "বইয়ের কাছে ফিরুন")}</button>
    </main>
  );
}
