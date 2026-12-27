import { useEffect, useRef, useState, type FormEvent } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { dateThere, timeThere } from "../../clock";
import { sound } from "../../audio";
import { isEmail } from "../../components/Chrome";
import { useLang } from "../../i18n";
import { useLetter } from "./shared";
import boat from "../../assets/foot/boat.webp";
import star from "../../assets/foot/star.webp";

const WAVES = [0, 1, 2, 3, 4].map((i) => `M126 ${38 + i * 11} q10 -7 20 0 t20 0 t20 0 t20 0 t20 0`).join(" ");

/**
 * A postcard, painting side up. It turns over as it is reached; the address goes on its line, and
 * posting it brings down the postmark of Kolkata with the date and the time it is there.
 */
export default function Postcard() {
  const { lang, L, num } = useLang();
  const still = useReducedMotion();
  const { label, done } = useLetter();
  const ref = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null);
  const [back, setBack] = useState(Boolean(still)), byHand = useRef(false);
  const [email, setEmail] = useState(""), [state, setState] = useState<"idle" | "bad" | "ok">("idle");
  const [mark, setMark] = useState({ day: "", time: "" });

  // long enough on its painting to be seen, then over
  const seen = useInView(ref, { once: true, amount: 0.62 });
  useEffect(() => {
    if (!seen || still) return;
    const t = window.setTimeout(() => { if (!byHand.current) { setBack(true); sound.lift(); } }, 900);
    return () => window.clearTimeout(t);
  }, [seen, still]);
  const turn = () => { byHand.current = true; setBack((b) => !b); sound.lift(); };

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!isEmail(email)) { setState("bad"); field.current?.focus(); return; }
    const { day, month, year } = dateThere(), [h, m] = timeThere().split(":").map(Number);
    const months = lang === "bn"
      ? ["জানু", "ফেব্রু", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টে", "অক্টো", "নভে", "ডিসে"]
      : ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    setMark({ day: num(`${day} ${months[month]} ${year}`), time: num(`${h % 12 || 12}:${String(m).padStart(2, "0")}`) + (lang === "bn" ? "" : h < 12 ? " AM" : " PM") });
    setState("ok");
    sound.laid();
  };

  return (
    <div className="post">
      <div ref={ref} className="card" data-back={back || undefined} data-sent={state === "ok" || undefined}>
        <div className="card-turn">
          <div className="card-face card-front" inert={back}><img src={boat} alt={L("A boat on still water, painted in thin colour", "শান্ত জলে একটি নৌকা, হালকা রঙে আঁকা")} width={1360} height={970} loading="lazy" decoding="async" /></div>
          <form className="card-face card-rear" inert={!back} noValidate onSubmit={send}>
            <div className="card-says">
              <p className="title-1">{label.split(/(?<=[.।]) /).map((s) => <span key={s}>{s} </span>)}</p>
              <p className="card-print" lang="en">Village Music, Abanindranath Tagore</p>
            </div>
            <div className="card-to">
              <span className="card-stamp" aria-hidden><img src={star} alt="" width={300} height={375} loading="lazy" decoding="async" /><span>{L("Kolkata", "কলকাতা")}</span></span>
              <svg className="card-mark" viewBox="0 0 230 120" aria-hidden fill="none" stroke="currentColor">
                <circle cx="60" cy="60" r="55" strokeWidth="2.2" /><circle cx="60" cy="60" r="36" strokeWidth="1.2" />
                <path d={WAVES} strokeWidth="2.4" />
                <path id="card-ring" d="M60 60 m-41 0 a41 41 0 1 1 82 0 a41 41 0 1 1 -82 0" stroke="none" />
                <text className="card-city" fill="currentColor" stroke="none"><textPath href="#card-ring" startOffset="25%" textAnchor="middle">{L("KOLKATA", "কলকাতা")}</textPath></text>
                <text x="60" y="56" textAnchor="middle" fill="currentColor" stroke="none">{mark.day}</text>
                <text x="60" y="73" textAnchor="middle" fill="currentColor" stroke="none">{mark.time}</text>
              </svg>
              <label htmlFor="news" className="label">{L("Your email", "আপনার ইমেল")}</label>
              <input ref={field} id="news" type="email" autoComplete="off" className="field" placeholder="name@example.com" value={email} readOnly={state === "ok"} onChange={(e) => { setEmail(e.target.value); setState("idle"); }} aria-invalid={state === "bad"} aria-describedby="news-state" />
              <div className="card-foot">
                {state === "ok"
                  ? <button key="again" type="button" className="link-u min-h-11" onClick={() => { setEmail(""); setState("idle"); field.current?.focus(); }}>{L("Another address", "অন্য ঠিকানা")}</button>
                  : <button key="post" type="submit" className="pill pill-ink">{L("Post it", "ডাকে দিন")}</button>}
              </div>
            </div>
          </form>
        </div>
      </div>
      <div className="post-below">
        <button className="link-u label min-h-11" onClick={turn}>{back ? L("See the painting", "ছবিটা দেখুন") : L("Turn it over", "উল্টে দেখুন")}</button>
        <p id="news-state" className="label" role="status">
          {state === "bad" && L("That email address looks incomplete.", "ইমেল ঠিকানাটা সম্পূর্ণ মনে হচ্ছে না।")}
          {state === "ok" && <>{done} {L("(Concept: nothing was sent or saved.)", "(এটা একটা খসড়া: কিছুই পাঠানো বা রাখা হয়নি।)")}</>}
        </p>
      </div>
    </div>
  );
}
