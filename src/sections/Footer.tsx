import { useState, type ReactNode } from "react";
import { SITE } from "../site.config";
import { CREDITS } from "../scenes";
import { isOnAir, timeThere, useClock, type Light } from "../clock";
import { useLang } from "../i18n";
import { EmailForm, LampSwitch } from "../components/Chrome";
import { useVersion } from "../try";
import river from "../assets/scenes/river-view.webp";

type Lamp = { light: Light; onLight: (l: Light) => void };

/** The last page: a letter when there is news, and the small print. His name is at the top of every page, so it is not repeated large. */
export default function Footer(lamp: Lamp) {
  const version = useVersion("footer");
  return (
    <footer id="footer" data-ground={version === 2 || version === 4 ? "footer" : "end"} className="sec foot-page" data-version={version} data-block>
      {version === 2 ? <Postcard /> : version === 3 ? <LastPage /> : version === 4 ? <OneLine /> : <ByLamp {...lamp} />}
    </footer>
  );
}

// ── what every version has to say ──
function useLetter() {
  const { L } = useLang();
  return {
    label: L("A letter when there’s a new book. Not before.", "নতুন বই এলে একটা চিঠি। তার আগে নয়।"),
    button: L("Write to me", "আমাকে লিখবেন"),
    done: L("Done. You’ll hear from us when there’s a book.", "হয়ে গেছে। বই এলেই জানাব।"),
  };
}
function Letter() {
  return <EmailForm id="news" {...useLetter()} />;
}
function Concept() {
  const { L } = useLang();
  return <p>{L(
    "Concept, not an official site. It takes no money and keeps no personal details. Titles and covers belong to Sayak Aman and his publishers, and are shown here only for this proposal.",
    "এটি একটি খসড়া, সরকারি ওয়েবসাইট নয়। এখানে টাকা নেওয়া হয় না, ব্যক্তিগত তথ্যও রাখা হয় না। বইয়ের নাম ও প্রচ্ছদের স্বত্ব সায়ক আমান ও তাঁর প্রকাশকদের, এখানে শুধু এই প্রস্তাবের জন্য দেখানো হয়েছে।"
  )}</p>;
}
function Paintings() {
  const { L } = useLang();
  return (
    <details>
      <summary className="link-u min-h-11 w-fit cursor-pointer content-center">{L("Paintings on this site", "এই সাইটের ছবি")}</summary>
      <ul className="mt-2" lang="en">{CREDITS.map((c) => <li key={c}>{c}</li>)}</ul>
      <p className="mt-3">{L("All in the public domain, from Wikimedia Commons. Behind a book, each is printed in that book’s colours.", "সবই পাবলিক ডোমেনে, উইকিমিডিয়া কমন্স থেকে নেওয়া। বইয়ের পিছনে প্রতিটি সেই বইয়ের রঙে ছাপা।")}</p>
    </details>
  );
}
function Channel() {
  const { L } = useLang();
  return <a className="link-u inline-flex min-h-11 items-center" href={SITE.youtube} target="_blank" rel="noreferrer">{L("Midnight Horror Station on YouTube", "ইউটিউবে মিডনাইট হরর স্টেশন")}</a>;
}
function Notes({ children }: { children?: ReactNode }) {
  return <div className="foot-notes label"><Concept />{children}<Paintings /><Channel /></div>;
}

// ── 1. The lamp from the top of the page, on the last table. Its light falls on the letter. ──
function ByLamp({ light, onLight }: Lamp) {
  const { L } = useLang();
  return (
    <>
      <div className="foot-lamp" data-lit={light === "night" || undefined}>
        <LampSwitch className="lamp-large" light={light} onLight={onLight} />
        <p className="label">{light === "night" ? L("Pull the string and it’s day again.", "দড়িটা টানলেই আবার দিন।") : L("Pull the string and it’s night.", "দড়িটা টানলেই রাত।")}</p>
        <Letter />
      </div>
      <Notes />
    </>
  );
}

// ── 2. A postcard: the address goes on its lines, and sending it brings down the postmark. ──
function Postcard() {
  const { L } = useLang();
  const { label, button, done } = useLetter();
  const [email, setEmail] = useState(""), [state, setState] = useState<"idle" | "bad" | "ok">("idle");
  return (
    <>
      <form
        className="card" data-sent={state === "ok" || undefined} noValidate
        onSubmit={(e) => { e.preventDefault(); setState(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ? "ok" : "bad"); }}
      >
        <p className="card-says title-1">{label}</p>
        <div className="card-to">
          <span className="card-stamp" aria-hidden><img src={river} alt="" loading="lazy" decoding="async" /></span>
          <svg className="card-mark" viewBox="0 0 120 120" aria-hidden fill="none" stroke="currentColor">
            <circle cx="60" cy="60" r="55" strokeWidth="2" /><circle cx="60" cy="60" r="37" strokeWidth="1.2" />
            <path id="card-ring" d="M60 60 m-43.5 0 a43.5 43.5 0 1 1 87 0 a43.5 43.5 0 1 1 -87 0" stroke="none" />
            <text fill="currentColor" stroke="none"><textPath href="#card-ring" startOffset="25%" textAnchor="middle">{L("KOLKATA", "কলকাতা")}</textPath></text>
            <text className="card-hour" x="60" y="61" textAnchor="middle" dominantBaseline="middle" fill="currentColor" stroke="none">{L("10 PM", "রাত ১০")}</text>
          </svg>
          <label htmlFor="news" className="label">{L("To", "প্রাপক")}</label>
          <input id="news" type="email" autoComplete="off" className="field" placeholder="name@example.com" value={email} onChange={(e) => { setEmail(e.target.value); setState("idle"); }} aria-invalid={state === "bad"} aria-describedby="news-state" />
          <button type="submit" className="pill">{button}</button>
          <p id="news-state" className="label" role="status">
            {state === "bad" && L("That email address looks incomplete.", "ইমেল ঠিকানাটা সম্পূর্ণ মনে হচ্ছে না।")}
            {state === "ok" && <>{done} {L("(Concept: nothing was sent or saved.)", "(এটা একটা খসড়া: কিছুই পাঠানো বা রাখা হয়নি।)")}</>}
          </p>
        </div>
      </form>
      <Notes />
    </>
  );
}

// ── 3. As a book ends: a narrow page that says how it was made. ──
function LastPage() {
  const { L, pick } = useLang();
  return (
    <div className="colophon">
      <Letter />
      <span className="colophon-rule" aria-hidden />
      <p className="name">{pick(SITE.author)}</p>
      <p className="hook">{L(
        "These pages are set in Geist and Anek Bangla. The paintings are by Gaganendranath and Abanindranath Tagore, and belong to everyone now. After ten at night in Kolkata, the light goes down.",
        "এই পাতাগুলো অনেক বাংলা আর গাইস্ট হরফে সাজানো। ছবিগুলো গগনেন্দ্রনাথ ও অবনীন্দ্রনাথ ঠাকুরের, এখন সবার। কলকাতায় রাত দশটা বাজলে আলো কমে আসে।"
      )}</p>
      <div className="colophon-notes label"><Channel /><Paintings /><Concept /></div>
    </div>
  );
}

// ── 4. One line, and the time in Kolkata. ──
function OneLine() {
  const { lang, L, num } = useLang();
  const time = useClock(timeThere), air = useClock(isOnAir), [h, m] = time.split(":").map(Number);
  const part = h < 4 || h >= 20 ? L("at night", "রাত") : h < 12 ? L("in the morning", "সকাল") : h < 16 ? L("in the afternoon", "দুপুর") : L("in the evening", "সন্ধে");
  const at = `${h % 12 || 12}:${String(m).padStart(2, "0")}`;
  return (
    <>
      <div className="foot-hour">
        <p className="title-0">{lang === "bn" ? <>কলকাতায় এখন {part} {num(at)}।</> : <>It’s {at} {part} in Kolkata.</>}</p>
        <a className="link-u lead" href="#/tonight">{air ? L("Tonight’s story is open until five.", "আজকের গল্প খোলা, ভোর পাঁচটা পর্যন্ত।") : L("Tonight’s story opens at ten.", "আজকের গল্প খুলবে রাত দশটায়।")}</a>
      </div>
      <Letter />
      <Notes />
    </>
  );
}
