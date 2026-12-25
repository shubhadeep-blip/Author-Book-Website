import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { BOOKS, FORMS, ROOMS, SITE, bookBySlug, inRoom, spellings } from "../site.config";
import { Cover } from "./Paper";
import { isOnAir, msToTen, pretend, useClock, type Light, type Pretend } from "../clock";
import { matches, useLang, type Bi, type Lang } from "../i18n";
import Modal from "./Modal";
import { Cross, LampIcon, Mark } from "./Icons";

export type SectionId = "top" | "shelf" | "listen" | "tonight" | "signed" | "about" | "footer";

// ─── Header ─────────────────────────────────────────────────────────────────
export function Header({
  dark, above, veil, cartCount, onLang, light, onLight, onHome, onCart, onBook, onSection, onSearch, onStart, soundOn, setSoundOn,
}: {
  dark: boolean; // sits on a dark section
  above: boolean; // content scrolls underneath; otherwise the books pass in front
  veil: boolean; // on narrow screens the picture scrolls underneath too
  cartCount: number;
  onLang: (l: Lang) => void;
  light: Light;
  onLight: (l: Light) => void;
  onHome: () => void;
  onCart: () => void;
  onBook: (slug: string) => void;
  onSection: (id: SectionId) => void;
  onSearch: () => void;
  onStart: () => void;
  soundOn: boolean;
  setSoundOn: (v: boolean) => void;
}) {
  const { lang, L, pick, num } = useLang();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
    };
    window.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc, true);
    return () => {
      window.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc, true);
    };
  }, [open]);
  const then = (fn: () => void) => () => { fn(); setOpen(false); };
  const row = (label: string, fn: () => void, extra?: ReactNode) => (
    <button key={label} className="rule-dotted link flex min-h-11 w-full items-center justify-between gap-3 text-left" onClick={then(fn)}>
      <span>{label}</span>{extra}
    </button>
  );
  const clocks: [Pretend, string][] = [
    ["nearly-ten", L("Ten seconds to ten", "দশটা বাজতে দশ সেকেন্ড")],
    ["afternoon", L("Three in the afternoon", "দুপুর তিনটে")],
    ["real", L("The real time", "আসল সময়")],
  ];

  return (
    <header
      ref={root}
      className="pointer-events-none fixed inset-x-0 top-0 [&_a]:pointer-events-auto [&_button]:pointer-events-auto"
      style={{ zIndex: open ? 50 : above ? 40 : 21, color: dark ? "var(--on-dark)" : "var(--ink)" }}
    >
      {veil && <div className="absolute inset-x-0 top-0 -z-10 h-[50px] bg-[linear-gradient(var(--bg)_86%,transparent)] lg:hidden" />}
      <div className="mx-4 flex h-[48px] items-center justify-between gap-1.5 sm:gap-3">
        <a
          href="#/"
          className="name link flex min-h-11 items-center gap-2 whitespace-nowrap sm:gap-2.5"
          onClick={(e) => { e.preventDefault(); onHome(); }}
          aria-label={`${SITE.author.en}, ${L("home", "প্রথম পাতা")}`}
          lang={lang}
        >
          <Mark />
          {pick(SITE.author)}
        </a>
        <div className="bar flex items-center sm:gap-3">
          <button className="link hidden min-h-11 px-2 md:block" onClick={() => onSection("shelf")}>{L("Books", "বই")}</button>
          <button className="link hidden min-h-11 px-2 md:block" onClick={() => onSection("listen")}>{L("Listen", "শুনুন")}</button>
          <button className="link min-h-11 whitespace-nowrap px-1.5 sm:px-2" onClick={then(onCart)} aria-label={L(`Cart, ${cartCount} ${cartCount === 1 ? "book" : "books"}`, `কার্ট, ${num(cartCount)}টি বই`)}>
            {L("Cart", "কার্ট")}{cartCount > 0 && <span key={cartCount} className="count">{num(cartCount)}</span>}
          </button>
          <button className="link min-h-11 px-1.5 sm:px-2" lang={lang === "en" ? "bn" : "en"} onClick={() => onLang(lang === "en" ? "bn" : "en")}>{lang === "en" ? "বাংলা" : "English"}</button>
          <button
            className="hit link !w-9 sm:!w-11"
            onClick={() => onLight(light === "night" ? "day" : "night")}
            aria-pressed={light === "night"}
            aria-label={L("Night light", "রাতের আলো")}
            title={L("Night light", "রাতের আলো")}
          >
            <LampIcon light={light} />
          </button>
          <button className="link min-h-11 pl-1.5 sm:pl-2" onClick={() => setOpen((v) => !v)} aria-expanded={open}>{L("Menu", "মেনু")}</button>
        </div>
      </div>

      {open && (
        <nav className="sheet pointer-events-auto absolute right-4 top-[50px] grid max-h-[calc(100svh-66px)] w-[min(720px,calc(100%-32px))] overflow-y-auto sm:grid-cols-[1.35fr_1fr]" aria-label={L("Site menu", "মেনু")}>
          <div className="order-2 p-6 sm:order-1 sm:p-8">
            {ROOMS.map((r) => (
              <div key={r.id} className="mb-6 last:mb-0">
                <p className="label muted">{pick(r.name)}</p>
                {inRoom(r.id).map((b) => (
                  <button key={b.slug} className="link flex min-h-10 w-full items-center text-left text-[18px] leading-[1.4]" onClick={then(() => onBook(b.slug))}>
                    <span lang="bn" className="serif">{b.title.bn}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div className="order-1 p-6 sm:order-2 sm:p-8 sm:border-l sm:[border-color:var(--line)]">
            {row(L("All the books", "সব বই"), () => onSection("shelf"))}
            {row(L("Heard it? Now read it", "গল্পটা শুনেছেন? এবার পড়ুন"), () => onSection("listen"))}
            {row(L("Where to start", "কোথা থেকে শুরু করবেন"), onStart)}
            {row(L("Tonight’s story", "আজ রাতের গল্প"), () => { window.location.hash = "#/tonight"; })}
            {row(L("About him", "ওঁর কথা"), () => onSection("about"))}
            {row(L("Search", "খুঁজুন"), onSearch, <kbd className="muted font-[inherit]">/</kbd>)}
            <button className="rule-dotted link flex min-h-11 w-full items-center justify-between text-left" onClick={() => setSoundOn(!soundOn)} aria-pressed={soundOn}>
              <span>{L("Sound", "শব্দ")}</span><span className="muted">{soundOn ? L("On", "চালু") : L("Off", "বন্ধ")}</span>
            </button>
            <p className="label muted mt-7">{L("For the meeting: set the clock", "মিটিংয়ের জন্য: ঘড়ি মেলান")}</p>
            {clocks.map(([k, name]) => row(name, () => pretend(k)))}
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
  if (s <= 60) return <span className="tabular-nums">{L(`${s} ${s === 1 ? "second" : "seconds"} to go`, `আর ${num(s)} সেকেন্ড`)}</span>;
  const en = [h && `${h} h`, m && `${m} min`].filter(Boolean).join(" "), bn = [h && `${num(h)} ঘণ্টা`, m && `${num(m)} মিনিট`].filter(Boolean).join(" ");
  return <span className="tabular-nums">{L(`${en} to go`, `আর ${bn}`)}</span>;
}

export function BottomBar({ hidden, onFind, onStart }: { hidden: boolean; onFind: () => void; onStart: () => void }) {
  const { L } = useLang();
  const air = useClock(isOnAir);
  return (
    <div className="foot" style={{ opacity: hidden ? 0 : 1, visibility: hidden ? "hidden" : "visible" }}>
      <a href="#/tonight" className="link flex min-w-0 items-center gap-2.5" key={String(air)}>
        <span className="on-air" data-on={air || undefined} aria-hidden />
        <span className="fade">
          {air
            ? L("It’s past ten. Tonight’s story is open until five.", "দশটা বেজে গেছে। আজকের গল্প খোলা ভোর পাঁচটা পর্যন্ত।")
            : <>{L("The stories start at ten. The books are open all day.", "গল্প শুরু রাত দশটায়। বই খোলা সারাদিন।")} <span className="muted whitespace-nowrap"><Countdown /></span></>}
        </span>
      </a>
      <div className="flex shrink-0 gap-2">
        <button className="pill" onClick={onFind}>{L("Heard a story? Find its book", "গল্প শুনেছেন? বইটা খুঁজুন")}</button>
        <button className="pill" onClick={onStart}>{L("Where to start", "কোথা থেকে শুরু")}</button>
      </div>
    </div>
  );
}

// ─── An email field that sends nothing ──────────────────────────────────────
/** The concept takes no personal details: what is typed is checked, then thrown away. */
export function EmailForm({ id, label, button, done }: { id: string; label: string; button: string; done: string }) {
  const { L } = useLang();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "bad" | "ok">("idle");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
    setState(ok ? "ok" : "bad");
    if (ok) setEmail("");
  };
  return (
    <form onSubmit={submit} noValidate className="max-w-[520px]">
      <label htmlFor={id}>{label}</label>
      <div className="mt-3 flex flex-wrap items-end gap-4">
        <input
          id={id} type="email" autoComplete="off" className="field min-w-[200px] flex-1" placeholder={L("name@example.com", "name@example.com")}
          value={email} onChange={(e) => { setEmail(e.target.value); setState("idle"); }}
          aria-invalid={state === "bad"} aria-describedby={`${id}-state`}
        />
        <button type="submit" className="pill pill-ink">{button}</button>
      </div>
      <p id={`${id}-state`} className="label mt-3 min-h-[42px]" role="status">
        {state === "bad" && L("That email address looks incomplete.", "ইমেল ঠিকানাটা সম্পূর্ণ মনে হচ্ছে না।")}
        {state === "ok" && <>{done} <span className="muted">{L("(Concept: nothing was sent or saved.)", "(এটা একটা খসড়া: কিছুই পাঠানো বা রাখা হয়নি।)")}</span></>}
      </p>
    </form>
  );
}

// ─── Where to start ─────────────────────────────────────────────────────────
const MOODS: { id: string; name: Bi; story: string; novel: string }[] = [
  { id: "fear", name: { en: "frightened", bn: "ভয় পেতে" }, story: "noyti-raktakto-rabibar", novel: "hawar-raat" },
  { id: "puzzle", name: { en: "puzzled", bn: "ধাঁধায় পড়তে" }, story: "ghumatechhe", novel: "tar-chokher-taray" },
  { id: "away", name: { en: "somewhere else", bn: "অন্য কোথাও যেতে" }, story: "mrito-pechader-gaan", novel: "ghumghat" },
  { id: "heart", name: { en: "a little heartbroken", bn: "একটু মন ভাঙতে" }, story: "bhalobesechhilo-jara", novel: "bhasanbari" },
];

export function WhereToStart({ onResolve, onClose }: { onResolve: (slug: string) => void; onClose: () => void }) {
  const { L, pick } = useLang();
  const [mood, setMood] = useState("fear");
  const [size, setSize] = useState<"story" | "novel" | "page">("novel");
  const slug = size === "page" ? "sayaknama" : MOODS.find((m) => m.id === mood)![size];
  const b = bookBySlug(slug);
  const choice = (on: boolean, name: string, set: () => void, dim = false) => (
    <button key={name} className="choice" onClick={set} aria-pressed={on} disabled={dim}>{name}</button>
  );
  return (
    <Modal label={L("Where to start", "কোথা থেকে শুরু করবেন")} onClose={onClose} className="max-w-[660px] p-6 sm:p-10">
      <div className="flex items-start justify-between">
        <p className="title-2">{L("Where to start", "কোথা থেকে শুরু করবেন")}</p>
        <button className="hit link -mr-3 -mt-2" onClick={onClose} aria-label={L("Close", "বন্ধ করুন")}><Cross /></button>
      </div>
      <p className="label muted mt-7">{L("I have time for", "হাতে সময় আছে")}</p>
      <div className="mt-3 flex flex-wrap gap-2.5">
        {choice(size === "novel", L("a whole novel", "আস্ত একটা উপন্যাসের"), () => setSize("novel"))}
        {choice(size === "story", L("one story tonight", "আজ রাতে একটা গল্পের"), () => setSize("story"))}
        {choice(size === "page", L("just a page or two", "শুধু দু-এক পাতার"), () => setSize("page"))}
      </div>
      <p className={`label muted mt-7 transition-opacity ${size === "page" ? "opacity-40" : ""}`}>{L("I’d like to be", "আমি চাই")}</p>
      <div className="mt-3 flex flex-wrap gap-2.5">
        {MOODS.map((m) => choice(size !== "page" && mood === m.id, pick(m.name), () => setMood(m.id), size === "page"))}
      </div>
      <div key={slug} className="fade rule mt-9 flex min-h-[184px] items-start gap-6 pt-8" aria-live="polite">
        <Cover book={b} className="h-[150px] w-[101px] shrink-0" />
        <div>
          <p lang="bn" className="title-2 !text-[28px]">{b.title.bn}</p>
          <p className="muted">{b.title.en}</p>
          <p className="mt-3">{pick(b.hook)}</p>
        </div>
      </div>
      <button className="pill pill-ink mt-6" onClick={() => onResolve(slug)}>{L("Show me on the shelf", "তাকে দেখান")}</button>
    </Modal>
  );
}

// ─── Search ─────────────────────────────────────────────────────────────────
export function Search({ onPick, onClose }: { onPick: (slug: string) => void; onClose: () => void }) {
  const { L, pick, num } = useLang();
  const [q, setQ] = useState("");
  const results = BOOKS.filter((b) => {
    const room = ROOMS.find((r) => r.id === b.room)!.name, form = FORMS[b.form];
    return matches(q, [...spellings(b), room.en, room.bn, form.en, form.bn, String(b.year), num(b.year)]);
  });
  const label = L("A title, in Bengali or English", "বইয়ের নাম, বাংলা বা ইংরেজিতে");
  return (
    <Modal label={L("Search the books", "বই খুঁজুন")} onClose={onClose} className="max-w-[620px] !mt-[12svh] p-6 sm:p-9">
      <div className="flex items-center gap-3">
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
      <div className="mt-6 min-h-[60px]" role="status">
        {results.length === 0 && <p className="muted py-3">{L("Nothing on this frequency. Try part of the title.", "এই ফ্রিকোয়েন্সিতে কিছু নেই। নামের একটা অংশ লিখে দেখুন।")}</p>}
        {results.map((b, i) => (
          <button key={b.slug} className={`${i ? "rule-dotted" : ""} link flex min-h-12 w-full items-center justify-between gap-4 py-3 text-left`} onClick={() => onPick(b.slug)}>
            <span><span lang="bn" className="serif block text-[21px] leading-[1.4]">{b.title.bn}</span><span className="label muted block">{b.title.en}</span></span>
            <span className="label muted shrink-0">{pick(FORMS[b.form])}, {num(b.year)}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
