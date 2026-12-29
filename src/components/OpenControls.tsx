import { useEffect, useState } from "react";
import type { Book } from "../site.config";
import { FOLIOS, loadFonts, pageDataURL } from "../textures";
import { S, onePage } from "../stageState";
import { useLang } from "../i18n";
import { sound } from "../audio";
import { useLow } from "./Reveal";
import { Arrow, Cross, SoundIcon } from "./Icons";

/** Toolbar for the open book. */
export default function OpenControls({
  page, canMark, onTurn, onClose, hl, setHl, soundOn, setSoundOn, marked, onClear, onCopyLink, onAdd,
}: {
  page: number;
  canMark: boolean; // highlighting needs the 3D page
  onTurn: (dir: 1 | -1) => void;
  onClose: () => void;
  hl: null | "pink" | "yellow";
  setHl: (v: null | "pink" | "yellow") => void;
  soundOn: boolean;
  setSoundOn: (v: boolean) => void;
  marked: boolean; // this spread has highlights
  onClear: () => void;
  onCopyLink: () => Promise<boolean>;
  onAdd?: () => void; // missing when the book is not sold here
}) {
  const { L, num } = useLang();
  const spread = (page - 1) >> 1, one = onePage();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  const last = one ? page >= FOLIOS : (spread + 1) * 2 >= FOLIOS;
  const pens = { pink: L("Pink highlighter", "গোলাপি হাইলাইটার"), yellow: L("Yellow highlighter", "হলুদ হাইলাইটার") };

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-3 z-30 flex justify-center" role="region" aria-label={L("The open book", "খোলা বই")}>
      <div className="tab bar pointer-events-auto flex flex-wrap items-center justify-center px-1 py-1.5 !rounded-[28px] sm:gap-x-4 sm:px-4" role="toolbar" aria-label={L("Reading tools", "পড়ার সরঞ্জাম")}>
        <span className="flex items-center">
          <button className="hit link" onClick={() => onTurn(-1)} disabled={one ? page <= 1 : spread <= 0} aria-label={L("Previous page", "আগের পাতা")}><Arrow dir="left" /></button>
          <button className="link h-11 w-[58px] text-center sm:w-[104px]" onClick={async () => { const ok = await onCopyLink(); setCopied(ok); if (ok) sound.tick(); }} title={L("Copy a link to this page", "এই পাতার লিঙ্ক কপি করুন")}>
            <span className="sr-only">{L("Pages", "পাতা")} </span>{copied ? (one ? L("Copied", "কপি হল") : L("Link copied", "লিঙ্ক কপি হয়েছে")) : `${num(one ? page : `${spread * 2 + 1}–${spread * 2 + 2}`)} / ${num(FOLIOS)}`}
          </button>
          <button className="hit link" onClick={() => onTurn(1)} disabled={last} aria-label={L("Next page", "পরের পাতা")}><Arrow dir="right" /></button>
        </span>
        {last && onAdd && <button className="link-u h-11 max-sm:order-first max-sm:basis-full" onClick={onAdd}>{L("Keep reading: add to cart", "বাকিটা পড়ুন: কার্টে রাখুন")}</button>}
        {canMark && !last && <span className="flex items-center" role="group" aria-label={L("Highlighter", "হাইলাইটার")}>
          {(["pink", "yellow"] as const).map((c) => (
            <button key={c} className="hit !w-10" onClick={() => setHl(hl === c ? null : c)} aria-pressed={hl === c} aria-label={pens[c]}>
              <span className={`size-[18px] rounded-full outline-offset-[3px] ${hl === c ? "outline outline-[1.5px]" : ""}`} style={{ background: c === "pink" ? "#FFA9CB" : "#FFE873" }} />
            </button>
          ))}
          {marked && <button className="link h-11 px-2" onClick={onClear}>{L("Clear", "মুছুন")}</button>}
        </span>}
        {/* on a phone it is in the menu: here the tools keep to one line */}
        <button className="hit link max-sm:!hidden" onClick={() => setSoundOn(!soundOn)} aria-pressed={soundOn} aria-label={L("Sound of the pages", "পাতার শব্দ")} title={soundOn ? L("Sound on", "শব্দ চালু") : L("Sound off", "শব্দ বন্ধ")}><SoundIcon on={soundOn} /></button>
        <button className="hit link" onClick={onClose} aria-label={L("Close the book", "বই বন্ধ করুন")}><Cross /></button>
      </div>
    </div>
  );
}

/** The open pages lying flat, for browsers that cannot show the 3D book. In a low window, where a whole page would be too small to read, one is laid over the book as wide as a column of text and scrolled. */
export function FlatPages({ book, page }: { book: Book; page: number }) {
  const [ready, setReady] = useState(false); // a page is drawn once and kept, so not before its typefaces are here
  useEffect(() => { void loadFonts().then(() => setReady(true)); }, []);
  const first = ((page - 1) >> 1) * 2, low = useLow();
  if (!ready) return null;
  if (low) return (
    <div key={page} className="page-low fade" data-block><img src={pageDataURL(book, page - 1, S.inscription)} alt="" draggable={false} /></div>
  );
  return (
    <div className="fade pointer-events-none fixed inset-x-4 top-[var(--head)] z-20 flex h-[calc(100svh-var(--head)-90px)] items-center justify-center py-4" aria-hidden>
      {(onePage() ? [page - 1] : [first, first + 1]).map((i) => (
        <img key={i} src={pageDataURL(book, i, S.inscription)} alt="" className="fade max-h-full max-w-full flex-none shadow-[10px_18px_36px_rgba(0,0,0,0.3)] md:max-w-[50%]" draggable={false} />
      ))}
    </div>
  );
}
