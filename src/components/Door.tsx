import { useEffect, useRef, useState, type FormEvent } from "react";
import { EXAMPLE, enter, join, newCode } from "../account";
import { useLang } from "../i18n";
import { isEmail } from "./Chrome";
import Ask, { figures } from "./Ask";

const LONG = 6; // figures in a code
const TYPED = 70; // ms from one to the next, when it is filled in

/**
 * One door for everybody: the email address, then the code that would arrive there. Whoever has an account is in;
 * whoever is new is asked for a name, and has one. So nobody has to know which of the two they are, and there is no
 * password to forget. It is a concept, so no email goes out: the code is on the page, and the page says so.
 * `email`: already known, as after an order. `onDraft`: what has been typed so far, for the card beside it.
 */
export default function Door({ page = false, email: given = "", name: called = "", onIn, onDraft }: {
  page?: boolean; // it is the page itself, not a dialog over another one
  email?: string;
  name?: string;
  onIn: () => void;
  onDraft?: (d: { email: string; name: string }) => void;
}) {
  const { lang, L, num } = useLang();
  const [step, setStep] = useState<"email" | "code" | "name">(given ? "code" : "email");
  const [email, setEmail] = useState(given);
  const [name, setName] = useState(called);
  const [code, setCode] = useState(newCode);
  const [typed, setTyped] = useState("");
  const [bad, setBad] = useState<string | null>(null);
  const [again, setAgain] = useState(false); // a second code was asked for
  const [right, setRight] = useState(false);
  const root = useRef<HTMLFormElement>(null), wait = useRef(0);
  useEffect(() => () => window.clearTimeout(wait.current), []);
  useEffect(() => onDraft?.({ email, name }), [email, name]); // eslint-disable-line react-hooks/exhaustive-deps
  // each step begins in its own field. The page itself does not: on a phone that would throw up the keyboard
  const begun = useRef(!page);
  useEffect(() => {
    if (begun.current) root.current?.querySelector("input")?.focus({ preventScroll: !page });
    begun.current = true;
  }, [step, page]);

  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const to = (s: typeof step) => { setBad(null); setStep(s); };
  const check = (v: string) => {
    if (v !== code) {
      setBad(v.length < LONG ? L("Enter all 6 digits.", "৬টা সংখ্যাই লিখুন।") : L("That isn’t the code. Check it and try again.", "কোডটা মিলছে না। আর একবার দেখে লিখুন।"));
      return;
    }
    setBad(null);
    setRight(true); // seen for a moment, before the page goes on
    wait.current = window.setTimeout(() => {
      if (enter(email, lang)) onIn();
      else if (called) { join(email, called); onIn(); } // the parcel has the name already
      else { setRight(false); to("name"); }
    }, still() ? 0 : 480);
  };
  const type = (value: string) => {
    if (right) return;
    const v = figures(value).slice(0, LONG);
    window.clearTimeout(wait.current);
    setTyped(v);
    setBad(null);
    if (v.length === LONG && v !== typed) check(v);
  };
  /** Typed in by itself, a figure at a time. */
  const fill = () => {
    if (right) return;
    root.current?.querySelector("input")?.focus();
    if (still()) return type(code);
    const next = (n: number) => {
      setTyped(code.slice(0, n));
      if (n < LONG) wait.current = window.setTimeout(next, TYPED, n + 1); else check(code);
    };
    setBad(null);
    window.clearTimeout(wait.current);
    next(1);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (right) return;
    const miss = (why: string) => { setBad(why); root.current?.querySelector("input")?.focus(); };
    if (step === "email") {
      if (!email.trim()) return miss(L("Enter your email address.", "ইমেল ঠিকানা দিন।"));
      if (!isEmail(email)) return miss(L("That email address looks incomplete.", "ইমেল ঠিকানাটা সম্পূর্ণ মনে হচ্ছে না।"));
      setCode(newCode()); setTyped(""); setAgain(false);
      to("code");
    } else if (step === "code") {
      if (typed.length === LONG && typed === code) check(typed); else { check(typed); root.current?.querySelector("input")?.focus(); }
    } else {
      if (!name.trim()) return miss(L("Enter your name.", "আপনার নাম লিখুন।"));
      join(email, name);
      onIn();
    }
  };

  const Title = page ? "h1" : "h2";
  return (
    <form ref={root} className="door" onSubmit={submit} noValidate>
      <div key={step} className="door-step">
        <Title className="title-1">
          {step === "email" ? L("Log in or sign up", "লগ ইন করুন বা অ্যাকাউন্ট খুলুন") : step === "code" ? L("Enter your code", "কোডটা লিখুন") : L("What’s your name?", "আপনার নাম?")}
        </Title>
        {step === "email" && (
          <>
            <p className="label quiet-note">
              {L("This is a concept: nothing you type is sent or saved.", "এটা একটা খসড়া: যা লিখবেন তা কোথাও পাঠানো বা রাখা হয় না।")}{" "}
              <button type="button" className="link-u" onClick={() => { setEmail(EXAMPLE.email); setBad(null); }}>{L("Fill in an example", "নমুনা দিয়ে ভরে দিন")}</button>
            </p>
            <Ask id="door-email" data-first label={L("Email", "ইমেল")} type="email" inputMode="email" value={email} onType={(v) => { setEmail(v); setBad(null); }} bad={bad} />
            <button type="submit" className="pill pill-ink">{L("Send me a code", "কোড পাঠান")}</button>
            <p className="label door-end">{L("No password to remember. If you’re new, this makes your account.", "পাসওয়ার্ড লাগে না। নতুন হলে এতেই অ্যাকাউন্ট খুলে যাবে।")}</p>
          </>
        )}
        {step === "code" && (
          <>
            <p id="door-where" className="label quiet-note">
              {L("The 6 digits would go to ", "৬ সংখ্যার কোড যেত এই ঠিকানায়: ")}<span className="door-email">{email.trim()}</span>{L(".", "।")}{" "}
              <button type="button" className="link-u" onClick={() => to("email")}>{L("Change", "বদলান")}</button>
            </p>
            <div className="code" data-bad={Boolean(bad) || undefined} data-right={right || undefined}>
              <input
                id="door-code" data-first value={typed} onChange={(e) => type(e.target.value)} inputMode="numeric" autoComplete="off" spellCheck={false} required
                onSelect={(e) => { const n = e.currentTarget.value.length; e.currentTarget.setSelectionRange(n, n); }}
                aria-label={L("6-digit code", "৬ সংখ্যার কোড")} aria-invalid={Boolean(bad)} aria-describedby={bad ? "door-code-note" : "door-where door-slip"}
              />
              <span className="code-cells" aria-hidden>
                {Array.from({ length: LONG }, (_, i) => <span key={i} data-here={i === Math.min(typed.length, LONG - 1) || undefined}>{typed[i] && num(typed[i])}</span>)}
              </span>
              <p id="door-code-note" className="label" role="alert">{bad}</p>
            </div>
            {/* the email that does not come */}
            <p key={code} id="door-slip" className="slip label">
              <span>{again ? L("No email is sent here. Your new code:", "এখানে ইমেল যায় না। আপনার নতুন কোড:") : L("No email is sent here. Your code:", "এখানে ইমেল যায় না। আপনার কোড:")}</span>
              <span className="slip-code">{num(code.slice(0, 3))} {num(code.slice(3))}</span>
              <button type="button" className="link-u" onClick={fill}>{L("Fill it in", "বসিয়ে দিন")}</button>
            </p>
            <button type="submit" className="pill pill-ink">{L("Continue", "এগিয়ে যান")}</button>
            <p className="label door-end"><button type="button" className="link-u" onClick={() => { if (right) return; window.clearTimeout(wait.current); setCode(newCode()); setTyped(""); setBad(null); setAgain(true); root.current?.querySelector("input")?.focus(); }}>{L("Send a new code", "নতুন কোড পাঠান")}</button></p>
          </>
        )}
        {step === "name" && (
          <>
            <p className="label quiet-note">{L("You’re new here. Your name goes on your parcels.", "আপনি এখানে নতুন। পার্সেল এই নামেই যাবে।")}</p>
            <Ask id="door-name" label={L("Full name", "পুরো নাম")} value={name} onType={(v) => { setName(v); setBad(null); }} bad={bad} />
            <button type="submit" className="pill pill-ink">{L("Make my account", "অ্যাকাউন্ট খুলুন")}</button>
          </>
        )}
      </div>
    </form>
  );
}
