import { isOnAir, useClock } from "../clock";
import { useLang } from "../i18n";
import { Countdown, EmailForm } from "../components/Chrome";

/** A reading page and nothing else. The story is his to choose, so its place is left empty and says so. */
export default function Tonight() {
  const { L } = useLang();
  const air = useClock(isOnAir);
  return (
    <main className="view mx-auto min-h-svh max-w-[728px] px-6 pb-32 pt-[132px] sm:pt-[180px]" data-block>
      <div key={String(air)} className="fade">
        <p className="flex items-center gap-2.5"><span className="on-air" data-on={air || undefined} aria-hidden />{air ? L("Open until five", "খোলা ভোর পাঁচটা পর্যন্ত") : <Countdown />}</p>
        <h1 className="title-1 mt-5">{air ? L("Tonight’s story", "আজ রাতের গল্প") : L("Tonight’s story opens at ten.", "আজকের গল্প খুলবে রাত দশটায়।")}</h1>
        {air ? (
          <div className="reading mt-12">
            <p>{L("Your story goes here.", "আপনার গল্প এখানে বসবে।")}</p>
            <p className="mt-6">{L(
              "Sayak, this page is yours. Pick one story each month. It opens to everyone at ten, with nothing to sign up for, and closes at five. This is the size and spacing it would be read in.",
              "সায়ক, এই পাতাটা আপনার। মাসে একটা গল্প বেছে দেবেন। রাত দশটায় সবার জন্য খুলবে, নাম লেখানোর ঝামেলা নেই, বন্ধ হবে ভোর পাঁচটায়। পাঠক এই মাপে, এই ফাঁকেই পড়বেন।"
            )}</p>
            <div className="mt-12 grid gap-[18px]" aria-hidden>
              {[100, 96, 100, 92, 100, 58].map((w, i) => <span key={i} className="block h-[14px] rounded-[2px] bg-current opacity-[0.13]" style={{ width: `${w}%` }} />)}
            </div>
            <p className="rule mt-20 pt-8">{L("After the last line comes the book the story leads to.", "শেষ লাইনের পরে থাকবে সেই বই, যেখানে গল্পটা নিয়ে যায়।")}</p>
          </div>
        ) : (
          <>
            <p className="reading mt-6">{L("Come back then, or have it sent to you.", "তখন আসুন, নয়তো পাঠিয়ে দেব।")}</p>
            <div className="mt-12"><EmailForm id="page-email" label={L("Your email", "আপনার ইমেল")} button={L("Send it to me at ten", "রাত দশটায় আমাকে পাঠান")} done={L("Done. It will reach you at ten tonight.", "হয়ে গেছে। আজ রাত দশটায় পৌঁছে যাবে।")} /></div>
          </>
        )}
        <a href="#/" className="link-u mt-14 inline-flex min-h-11 items-center">{L("Back to the books", "বইয়ের কাছে ফিরুন")}</a>
      </div>
    </main>
  );
}

export function NotFound() {
  const { L } = useLang();
  return (
    <main className="view mx-auto min-h-svh max-w-[728px] px-6 pb-32 pt-[132px] sm:pt-[180px]">
      <h1 className="title-1">{L("Nothing on this frequency.", "এই ফ্রিকোয়েন্সিতে কিছু নেই।")}</h1>
      <p className="mt-6">{L("The page may have moved, or the link may be missing a letter.", "পাতাটা হয়তো সরে গেছে, কিংবা লিঙ্কে একটা অক্ষর বাদ পড়েছে।")}</p>
      <a href="#/" className="pill mt-10">{L("Back to the books", "বইয়ের কাছে ফিরুন")}</a>
    </main>
  );
}
