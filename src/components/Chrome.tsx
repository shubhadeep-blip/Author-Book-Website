import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { BOOKS, FORMS, ROOMS, SITE, STORIES, inRoom, spellings } from "../site.config";
import { isOnAir, msToTen, pretend, useClock, type Light, type Pretend } from "../clock";
import { matches, useLang, type Lang } from "../i18n";
import { holdPage } from "../hold";
import { useAccount } from "../account";
import { DECK } from "../motion";
import Modal from "./Modal";
import { sound } from "../audio";
import { Arrow, Cross, LampIcon, SoundIcon } from "./Icons";

export type SectionId = "top" | "shelf" | "rooms" | "start" | "listen" | "tonight" | "signed" | "about" | "footer";

/** The lamp is switched by its string, which the button draws when it is pressed. The light follows the pull. */
const PULL_MS = 150; // when the switch is heard to give
export function LampSwitch({ light, onLight, className, children }: { light: Light; onLight: (l: Light) => void; className: string; children?: ReactNode }) {
  const { L } = useLang();
  const [pull, setPull] = useState(0);
  const to = useRef(light), wait = useRef(0);
  useEffect(() => { to.current = light; }, [light]);
  useEffect(() => () => window.clearTimeout(wait.current), []);
  const press = () => {
    to.current = to.current === "night" ? "day" : "night";
    sound.string(to.current === "night");
    setPull((n) => n + 1);
    window.clearTimeout(wait.current);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    wait.current = window.setTimeout(() => onLight(to.current), still ? 0 : PULL_MS);
  };
  const name = L("Night mode", "রাতের আলো");
  return (
    <button className={className} onClick={press} aria-pressed={light === "night"} aria-label={name} title={children ? undefined : name}>
      <LampIcon light={light} pull={pull} />{children}
    </button>
  );
}
function SoundSwitch({ on, set, className, children }: { on: boolean; set: (v: boolean) => void; className: string; children?: ReactNode }) {
  const { L } = useLang();
  return (
    <button className={className} onClick={() => set(!on)} aria-pressed={on} aria-label={L("Sound", "শব্দ")} title={children ? undefined : on ? L("Sound on", "শব্দ চালু") : L("Sound off", "শব্দ বন্ধ")}>
      <SoundIcon on={on} />{children}
    </button>
  );
}

// ─── Header ─────────────────────────────────────────────────────────────────
/** His name in the middle, where to go on the left, the tools on the right. */
export function Header({
  ink, above, veil, away, here, cartCount, onLang, light, onLight, onHome, onCart, onAccount, onBook, onSection, back, onSearch, soundOn, setSoundOn,
}: {
  ink: string; // the colour of whatever it lies on
  above: boolean; // content scrolls underneath; otherwise the books pass in front
  veil: boolean; // words fade out before they reach it
  away: boolean; // out of the way while the reader moves down the page
  here: SectionId | null; // the part of the home page in view
  cartCount: number;
  onLang: (l: Lang) => void;
  light: Light;
  onLight: (l: Light) => void;
  onHome: () => void;
  onCart: () => void;
  onAccount: () => void;
  onBook: (slug: string) => void;
  onSection: (id: SectionId) => void;
  back: { to: string; go: () => void } | null; // on every page but the first
  onSearch: () => void;
  soundOn: boolean;
  setSoundOn: (v: boolean) => void;
}) {
  const { lang, L, pick, num } = useLang();
  const me = useAccount();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const shut = () => setOpen(false); // the browser's own Back button leaves the menu too
    window.addEventListener("hashchange", shut);
    return () => window.removeEventListener("hashchange", shut);
  }, []);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
      [...root.current!.querySelectorAll<HTMLElement>("[aria-expanded]")].find((el) => el.offsetParent)?.focus(); // there are two, one to a layout
    };
    window.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc, true);
    const letGo = holdPage(root.current!);
    return () => {
      letGo();
      window.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc, true);
    };
  }, [open]);
  const shown = useRef(open);
  useEffect(() => { if (shown.current !== open) sound.sheet(open); shown.current = open; }, [open]);
  const then = (fn: () => void) => () => { fn(); setOpen(false); };
  const places: [SectionId, string][] = [
    ["shelf", L("Books", "বই")],
    ["listen", L("Audio stories", "অডিও গল্প")],
    ["start", L("Where to start", "কোথা থেকে শুরু")],
  ];
  const clocks: [Pretend, string][] = [
    ["nearly-ten", L("Ten seconds to ten", "দশটা বাজতে দশ সেকেন্ড")],
    ["afternoon", L("Three in the afternoon", "দুপুর তিনটে")],
    ["real", L("The real time", "আসল সময়")],
  ];
  const other = lang === "en" ? "bn" : "en";
  const menu = (className: string) => (
    <button className={`nav-link ${className}`} onClick={() => setOpen((v) => !v)} aria-expanded={open}>{open ? L("Close", "বন্ধ") : L("Menu", "মেনু")}</button>
  );
  const language = <button className="nav-link" lang={other} onClick={() => onLang(other)}>{other === "bn" ? "বাংলা" : "English"}</button>;
  let n = 0; // the rows of the menu come in one after another
  const row = (label: string, fn: () => void, extra?: ReactNode) => (
    <button key={label} className="menu-place" style={{ "--i": n++ } as CSSProperties} onClick={then(fn)}>
      <span className="title-1">{label}</span>{extra}
    </button>
  );

  return (
    <header
      ref={root} className="head" data-away={(away && !open) || undefined} data-veil={open ? undefined : veil || undefined}
      style={{ zIndex: open ? 50 : above ? 40 : 21, color: open ? "var(--ink)" : ink }}
    >
      <div ref={(el) => { DECK.head = el; }} className="head-row bar">
        <div className="head-side">
          {back && !open && (
            <button className="nav-link nav-back" onClick={back.go} aria-label={back.to}><Arrow dir="left" /><span>{back.to}</span></button>
          )}
          {menu("lg:hidden")}
          <nav className="nav-main" data-away={(back && !open) || undefined} aria-label={L("Main", "প্রধান")}>
            {places.map(([id, name]) => <button key={id} className="nav-link" onClick={then(() => onSection(id))} aria-current={here === id || undefined}>{name}</button>)}
          </nav>
        </div>
        <a
          href="#/" className="name" lang={lang}
          onClick={(e) => { e.preventDefault(); then(onHome)(); }}
          aria-label={`${pick(SITE.author)}, ${L("home", "প্রথম পাতা")}`}
        >
          {pick(SITE.author)}
        </a>
        <div className="head-side head-tools">
          <span className="contents max-md:hidden">{language}
            <LampSwitch className="nav-link nav-icon" light={light} onLight={onLight} />
            <SoundSwitch className="nav-link nav-icon" on={soundOn} set={setSoundOn} />
          </span>
          {me
            ? <button className="nav-link nav-me" onClick={then(onAccount)} aria-label={L("Your account", "আপনার অ্যাকাউন্ট")} title={me.name}><span>{[...me.name][0].toUpperCase()}</span></button>
            : <button className="nav-link nav-in" onClick={then(onAccount)}>{L("Log in", "লগ ইন")}</button>}
          <button className="nav-link" onClick={then(onCart)}>
            {L("Cart", "কার্ট")}{cartCount > 0 && <>{" "}<span key={cartCount} className="count"><span>{num(cartCount)}</span></span><span className="sr-only">{L(cartCount === 1 ? " book" : " books", "টি বই")}</span></>}
          </button>
          {menu("max-lg:hidden")}
        </div>
      </div>

      {open && (
        <nav className="menu" aria-label={L("Site menu", "মেনু")} data-lenis-prevent>
          <div className="menu-in">
            <div>
              {row(L("All the books", "সব বই"), () => onSection("shelf"))}
              {row(L("Browse by genre", "বইয়ের ধরন"), () => onSection("rooms"))}
              {row(L("Where to start", "কোথা থেকে শুরু"), () => onSection("start"))}
              {row(L("Audio stories", "অডিও গল্প"), () => onSection("listen"))}
              {row(L("Tonight’s free story", "আজ রাতের গল্প"), () => { window.location.hash = "#/tonight"; })}
              {row(L("Signed copies", "সই করা বই"), () => onSection("signed"))}
              {row(L("About Sayak", "লেখক পরিচিতি"), () => onSection("about"))}
              <div className="menu-tools" style={{ "--i": n } as CSSProperties}>
                <button className="act" onClick={then(onSearch)}>{L("Search", "খুঁজুন")}</button>
                <button className="act" onClick={then(onAccount)}>{me ? L("Your account", "আপনার অ্যাকাউন্ট") : L("Log in", "লগ ইন")}</button>
                <button className="act md:hidden" lang={other} onClick={() => onLang(other)}>{other === "bn" ? "বাংলা" : "English"}</button>
                <span className="menu-switches md:hidden">
                  <LampSwitch className="nav-icon" light={light} onLight={onLight}>{L("Night mode", "রাতের আলো")}</LampSwitch>
                  <SoundSwitch className="nav-icon" on={soundOn} set={setSoundOn}>{L("Sound", "শব্দ")}</SoundSwitch>
                </span>
              </div>
            </div>
            <div>
              <div className="menu-books">
                {ROOMS.map((r, i) => (
                  <div key={r.id} style={{ "--i": i + 2 } as CSSProperties}>
                    <p className="label">{pick(r.name)}</p>
                    {inRoom(r.id).map((b) => <button key={b.slug} lang="bn" className="menu-book title-3" onClick={then(() => onBook(b.slug))}>{b.title.bn}</button>)}
                  </div>
                ))}
              </div>
              <div className="menu-clock label">
                <p>{L("For the meeting: set the clock", "মিটিংয়ের জন্য: ঘড়ি মেলান")}</p>
                {clocks.map(([k, name]) => <button key={k} className="link-u min-h-11" onClick={then(() => pretend(k))}>{name}</button>)}
              </div>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

// ─── The day and night line ─────────────────────────────────────────────────
/** Time left until ten: hours and minutes, then seconds in the last minute. */
export function Countdown() {
  const { L, num } = useLang();
  const s = useClock(() => Math.ceil(msToTen() / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  const en = s <= 60 ? `${s} ${s === 1 ? "second" : "seconds"} to go` : `${[h && `${h} h`, m && `${m} min`].filter(Boolean).join(" ")} to go`;
  const bn = s <= 60 ? `আর ${s} সেকেন্ড` : `আর ${[h && `${h} ঘণ্টা`, m && `${m} মিনিট`].filter(Boolean).join(" ")}`;
  return <span className="tabular-nums">{num(L(en, bn))}</span>;
}

/** Whether tonight’s story is open. */
export function OnAir() {
  const { L } = useLang();
  const air = useClock(isOnAir);
  return (
    <a href="#/tonight" className="air link" key={String(air)}>
      <span className="on-air" data-on={air || undefined} aria-hidden />
      <span>{air ? L("Tonight’s free story is open until 5", "আজকের গল্প খোলা ভোর পাঁচটা পর্যন্ত") : <>{L("A free story, tonight at 10.", "আজ রাত দশটায় বিনামূল্যে একটা গল্প।")} <span className="air-left"><Countdown /></span></>}</span>
    </a>
  );
}

// ─── An email field that sends nothing ──────────────────────────────────────
/** The concept takes no personal details: what is typed is checked, then thrown away. */
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
export function EmailForm({ id, label, button, done, quiet = false, large = false }: { id: string; label: string; button: string; done: string; quiet?: boolean; large?: boolean }) {
  const { L } = useLang();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "bad" | "ok">("idle");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const ok = isEmail(email);
    setState(ok ? "ok" : "bad");
    if (ok) { setEmail(""); sound.post(); }
  };
  return (
    <form onSubmit={submit} noValidate className="letter" data-large={large || undefined}>
      <label htmlFor={id} className={quiet ? "sr-only" : large ? "title-1" : "lead"}>{label}</label>
      <div className="letter-row">
        <input
          id={id} type="email" autoComplete="off" className="field" placeholder={L("name@example.com", "name@example.com")}
          value={email} onChange={(e) => { setEmail(e.target.value); setState("idle"); }}
          aria-invalid={state === "bad"} aria-describedby={`${id}-state`}
        />
        <button type="submit" className="pill pill-ink">{button}</button>
      </div>
      <p id={`${id}-state`} className="label letter-state" role="status">
        {state === "bad" && L("That email address looks incomplete.", "ইমেল ঠিকানাটা সম্পূর্ণ মনে হচ্ছে না।")}
        {state === "ok" && <>{done} <span className="muted">{L("(Concept: nothing was sent or saved.)", "(এটা একটা খসড়া: কিছুই পাঠানো বা রাখা হয়নি।)")}</span></>}
      </p>
    </form>
  );
}

// ─── Search ─────────────────────────────────────────────────────────────────
export function Search({ onPick, onClose }: { onPick: (slug: string) => void; onClose: () => void }) {
  const { L, pick, num } = useLang();
  const [q, setQ] = useState("");
  /** The audio story that was typed, if it is in this book: many people know only that name. */
  const storyIn = (slug: string) => (q.trim() ? STORIES.find((s) => s.book === slug && matches(q, [s.title.bn, s.title.en, ...s.alsoSpelled])) : undefined);
  const results = BOOKS.filter((b) => {
    const room = ROOMS.find((r) => r.id === b.room)!.name, form = FORMS[b.form];
    return matches(q, [...spellings(b), room.en, room.bn, form.en, form.bn, String(b.year), num(b.year)]) || storyIn(b.slug);
  });
  const label = L("A book or an audio story", "বই বা অডিও গল্পের নাম");
  return (
    <Modal label={L("Search the books", "বই খুঁজুন")} onClose={onClose} className="search max-w-[720px] px-6 pt-6 sm:px-10 sm:pt-10">
      <div className="flex shrink-0 items-center gap-3">
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && results[0]) onPick(results[0].slug); }}
          placeholder={label}
          className="field"
          aria-label={label}
        />
        <button className="hit link shrink-0" onClick={onClose} aria-label={L("Close", "বন্ধ করুন")}><Cross /></button>
      </div>
      <div className="search-list" role="status">
        {results.length === 0 && <p className="lead py-3">{L("No book by that name. Try just part of it.", "এই নামে কোনো বই নেই। নামের একটা অংশ লিখে দেখুন।")}</p>}
        {results.map((b) => {
          const heard = storyIn(b.slug), extra = heard && heard.title.en !== b.title.en ? L(`Has the story ${heard.title.en}`, `এতে আছে ‘${heard.title.bn}’`) : `${pick(FORMS[b.form])}, ${num(b.year)}`;
          return (
            <button key={b.slug} className="list-row !grid-cols-[minmax(0,1fr)_auto]" onClick={() => onPick(b.slug)}>
              <span className="flex flex-wrap items-baseline gap-x-3 max-sm:flex-col"><span lang="bn" className="title-3">{b.title.bn}</span><span className="label">{b.title.en}</span></span>
              <span className="label shrink-0">{extra}</span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
