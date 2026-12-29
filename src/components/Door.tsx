import { useEffect, useRef, useState, type FormEvent } from "react";
import { EXAMPLE, enter, join, newCode } from "../account";
import { useLang } from "../i18n";
import { sound } from "../audio";
import { isEmail } from "./Chrome";
import Ask, { figures } from "./Ask";
import { COMPANIES, type Company } from "./SignIn";

const LONG = 6; // figures in a code
const TYPED = 70; // ms from one to the next, when it is filled in

/**
 * One door for everybody. First the account most people have already, with Google or with Apple: nothing to type and nothing to
 * wait for. Below it an email address, then the code that would arrive there. Whoever has an account here is in; whoever is new
 * is asked for a name, and has one. So nobody has to know which of the two they are, and there is no password to forget.
 *
 * It is a concept. No email goes out: the code is on the page, and the page says so. And Google's or Apple's own window is
 * neither opened nor imitated: the page says that it would come here, and goes on with a made-up reader.
 * `email`, `name`: already known, as after an order. `onDraft`: what is known so far, for the card beside it.
 */
export default function Door({ page = false, email: given = "", name: called = "", onIn, onDraft }: {
  page?: boolean; // it is the page itself, not a dialog over another one
  email?: string;
  name?: string;
  onIn: () => void;
  onDraft?: (d: { email: string; name: string }) => void;
}) {
  const { lang, L, num } = useLang();
  const [step, setStep] = useState<"start" | "with" | "code" | "name">("start");
  const [company, setCompany] = useState<Company>("google");
  /** Whose account Google or Apple would hand over: whoever has just paid, or else the made-up reader. */
  const who = called ? { email: given, name: called } : { email: EXAMPLE.email, name: EXAMPLE.name[lang] };
  const [email, setEmail] = useState(given);
  const [name, setName] = useState(called);
  const [code, setCode] = useState(newCode);
  const [typed, setTyped] = useState("");
  const [bad, setBad] = useState<string | null>(null);
  const [again, setAgain] = useState(false); // a second code was asked for
  const [right, setRight] = useState(false);
  const root = useRef<HTMLFormElement>(null), wait = useRef(0);
  useEffect(() => () => window.clearTimeout(wait.current), []);
  const shown = step === "with" ? who : { email, name };
  useEffect(() => onDraft?.(shown), [shown.email, shown.name]); // eslint-disable-line react-hooks/exhaustive-deps
  // each step begins at its first field or button. The page itself does not: on a phone that would throw up the keyboard
  const begun = useRef(!page), mend = useRef(false); // `mend`: back to put the address right
  useEffect(() => {
    if (begun.current) root.current?.querySelector<HTMLElement>(mend.current ? "input" : "[data-first]")?.focus({ preventScroll: !page });
    begun.current = true;
    mend.current = false;
  }, [step, page]);

  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const to = (s: typeof step) => { setBad(null); setStep(s); };
  const check = (v: string) => {
    if (v !== code) {
      setBad(v.length < LONG ? L("Enter all 6 digits.", "৬টা সংখ্যাই লিখুন।") : L("That isn’t the code. Check it and try again.", "কোডটা মিলছে না। আর একবার দেখে লিখুন।"));
      return;
    }
    setBad(null);
    sound.tick();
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
    if (step === "with") {
      sound.tick();
      if (!enter(who.email, lang)) join(who.email, who.name);
      onIn();
    } else if (step === "start") {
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

  const withIt = (c: Company) => L(`Continue with ${COMPANIES[c].name}`, `${COMPANIES[c].name} দিয়ে চালিয়ে যান`);
  const Title = page ? "h1" : "h2";
  return (
    <form ref={root} className="door" onSubmit={submit} noValidate>
      <div key={step} className="door-step">
        <Title className="title-1">
          {step === "start" ? L("Log in or sign up", "লগ ইন করুন বা অ্যাকাউন্ট খুলুন") : step === "with" ? withIt(company) : step === "code" ? L("Enter your code", "কোডটা লিখুন") : L("What’s your name?", "আপনার নাম?")}
        </Title>
        {step === "start" && (
          <>
            <p className="label quiet-note">{L("This is a concept: nothing is sent or saved.", "এটা একটা খসড়া: কিছুই পাঠানো বা রাখা হয় না।")}</p>
            <div className="door-ways">
              {(Object.keys(COMPANIES) as Company[]).map((c, i) => (
                <button key={c} type="button" className="way-in" data-first={i === 0 || undefined} onClick={() => { setCompany(c); to("with"); }}>{COMPANIES[c].mark}<span>{withIt(c)}</span></button>
              ))}
            </div>
            <p className="door-or label"><span>{L("or with your email", "অথবা ইমেল দিয়ে")}</span></p>
            <Ask id="door-email" label={L("Email", "ইমেল")} type="email" inputMode="email" value={email} onType={(v) => { setEmail(v); setBad(null); }} bad={bad} />
            <div className="door-go">
              <button type="submit" className="pill">{L("Send me a code", "কোড পাঠান")}</button>
              <button type="button" className="link-u label" onClick={() => { setEmail(EXAMPLE.email); setBad(null); }}>{L("Fill in an example", "নমুনা দিয়ে ভরে দিন")}</button>
            </div>
            <p className="label door-end">{L("There is no password to remember. If you’re new, any of these makes your account.", "পাসওয়ার্ড লাগে না। নতুন হলে এর যেকোনোটাতেই অ্যাকাউন্ট খুলে যাবে।")}</p>
          </>
        )}
        {step === "with" && (
          <>
            <p id="door-with" className="label quiet-note">
              {L(`${COMPANIES[company].name}’s own window would open here, to check that it’s you. This is a concept, so nothing is opened or sent.`, `আসল দোকানে এখানে ${COMPANIES[company].name}-এর নিজের জানলা খুলত, আপনাকে চিনে নিতে। এটা খসড়া, তাই কিছুই খোলা বা পাঠানো হয় না।`)}
            </p>
            <p className="who">
              <span className="who-mark" aria-hidden>{COMPANIES[company].mark}</span>
              <span className="who-name">{who.name}</span>
              <span className="label">{who.email}{!called && L(", a made-up reader", ", বানানো একজন পাঠক")}</span>
            </p>
            <button type="submit" data-first className="pill pill-ink" aria-describedby="door-with">{L(`Continue as ${who.name.split(/\s+/)[0]}`, `${who.name.split(/\s+/)[0]} নামে এগিয়ে যান`)}</button>
            <p className="label door-end">
              {L("The shop would get your name and email, and never a password.", "দোকান পেত শুধু আপনার নাম আর ইমেল, পাসওয়ার্ড কখনও নয়।")}{" "}
              <button type="button" className="link-u" onClick={() => to("start")}>{L("Choose another way", "অন্যভাবে ঢুকুন")}</button>
            </p>
          </>
        )}
        {step === "code" && (
          <>
            <p id="door-where" className="label quiet-note">
              {L("The 6 digits would go to ", "৬ সংখ্যার কোড যেত এই ঠিকানায়: ")}<span className="door-email">{email.trim()}</span>{L(".", "।")}{" "}
              <button type="button" className="link-u" onClick={() => { mend.current = true; to("start"); }}>{L("Change", "বদলান")}</button>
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
            <Ask id="door-name" data-first label={L("Full name", "পুরো নাম")} value={name} onType={(v) => { setName(v); setBad(null); }} bad={bad} />
            <button type="submit" className="pill pill-ink">{L("Make my account", "অ্যাকাউন্ট খুলুন")}</button>
          </>
        )}
      </div>
    </form>
  );
}
