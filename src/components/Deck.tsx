import { useEffect } from "react";
import { BOOKS, FEATURED, canSell, type Book } from "../site.config";
import { SCENES } from "../scenes";
import { DECK } from "../motion";
import { isPale, lit, wear } from "../ink";
import { useLang } from "../i18n";
import type { Mode } from "../stageState";
import Lettering from "./Lettering";
import { Buy } from "./Paper";

/** One poster to a book. One element for the whole site; `tick()` moves every panel. */
export default function Deck({ mode, night, flat, onView }: {
  mode: Mode;
  night: boolean;
  flat: boolean; // no WebGL: show printed covers instead of 3D books
  onView: (slug: string) => void;
}) {
  // decode every painting ahead of time, the featured ones first
  useEffect(() => {
    const imgs = [...DECK.panels].sort((a, b) => FEATURED.indexOf(b[0]) - FEATURED.indexOf(a[0])).map(([, el]) => el.firstElementChild as HTMLImageElement);
    void (async () => { for (const img of imgs) await img.decode().catch(() => {}); })();
  }, []);
  return (
    <div ref={(el) => { DECK.win = el; }} className="deck fade" data-mode={mode}>
      {BOOKS.map((b) => {
        const scene = SCENES[b.slug];
        return (
          <div
            key={b.slug}
            ref={(el) => { if (el) DECK.panels.set(b.slug, el); else DECK.panels.delete(b.slug); }}
            className="scene"
            data-pale={(!night && isPale(b)) || undefined}
            style={{ ...wear(lit(b, night)), visibility: "hidden" }}
          >
            <img src={scene.src} alt="" style={{ objectPosition: scene.focus }} decoding="async" draggable={false} />
            {mode === "home" && FEATURED.includes(b.slug) && <Poster book={b} onView={onView} />}
            {flat && (mode === "home" || mode === "detail") && (
              <span className="spot ![visibility:inherit] flex items-center justify-center">
                <img src={b.cover.front} alt={`${b.title.bn} (${b.title.en})`} className="h-[86%] rotate-[-5deg] shadow-[14px_22px_40px_rgba(0,0,0,0.4)]" draggable={false} />
              </span>
            )}
          </div>
        );
      })}
      <div ref={(el) => { DECK.spot = el; }} className="spot" />
    </div>
  );
}

/** What a poster says: the title as large as it will go, one line about the book, and the way in. */
function Poster({ book, onView }: { book: Book; onView: (slug: string) => void }) {
  const { lang, L, pick } = useLang();
  return (
    <div className="poster">
      <Lettering text={book.title.bn} lang="bn" className="poster-title" />
      <div className="poster-words">
        {lang === "en" && <p className="title-2">{book.title.en}</p>}
        <p className="hook">{pick(book.hook)}</p>
        <Buy price={canSell(book) ? book.listPrice : undefined} label={L("See the book", "বইটা দেখুন")} onClick={() => onView(book.slug)} />
      </div>
    </div>
  );
}
