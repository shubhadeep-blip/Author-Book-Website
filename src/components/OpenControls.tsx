import { useEffect, useState } from "react";
import type { Book } from "../site.config";
import { FOLIOS, loadFonts, pageDataURL } from "../textures";
import { S, isNarrow } from "../stageState";
import { useLang } from "../i18n";
import { Arrow, Cross } from "./Icons";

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
  const spread = (page - 1) >> 1, one = isNarrow();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  const last = one ? page >= FOLIOS : (spread + 1) * 2 >= FOLIOS;
  const pens = { pink: L("Pink highlighter", "গোলাপি হাইলাইটার"), yellow: L("Yellow highlighter", "হলুদ হাইলাইটার") };

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-[var(--foot-open)] z-30 flex justify-center">
      <div className="tab bar pointer-events-auto flex flex-wrap items-center justify-center gap-x-5 gap-y-0 px-5 pt-1" role="toolbar" aria-label={L("Reading tools", "পড়ার সরঞ্জাম")}>
        <span className="flex items-center">
          <button className="hit link" onClick={() => onTurn(-1)} disabled={one ? page <= 1 : spread <= 0} aria-label={L("Previous page", "আগের পাতা")}><Arrow dir="left" /></button>
          <button className="link h-11 w-[104px] text-center" onClick={async () => setCopied(await onCopyLink())} aria-label={L("Copy a link to this page", "এই পাতার লিঙ্ক কপি করুন")}>
            {copied ? L("Link copied", "লিঙ্ক কপি হয়েছে") : `${num(one ? page : `${spread * 2 + 1}–${spread * 2 + 2}`)} / ${num(FOLIOS)}`}
          </button>
          <button className="hit link" onClick={() => onTurn(1)} disabled={last} aria-label={L("Next page", "পরের পাতা")}><Arrow dir="right" /></button>
        </span>
        {last && onAdd && <button className="link-u h-11" onClick={onAdd}>{L("Keep reading: add to cart", "বাকিটা পড়ুন: কার্টে রাখুন")}</button>}
        {canMark && !last && <span className="flex items-center" role="group" aria-label={L("Highlighter", "হাইলাইটার")}>
          {(["pink", "yellow"] as const).map((c) => (
            <button key={c} className="hit !w-9" onClick={() => setHl(hl === c ? null : c)} aria-pressed={hl === c} aria-label={pens[c]}>
              <span className={`h-[14px] w-[24px] rounded-[2px] outline-offset-2 ${hl === c ? "outline outline-[1.5px]" : ""}`} style={{ background: c === "pink" ? "#FFA9CB" : "#FFE873" }} />
            </button>
          ))}
          {marked && <button className="link h-11 px-2" onClick={onClear}>{L("Clear", "মুছুন")}</button>}
        </span>}
        <button className="link h-11" onClick={() => setSoundOn(!soundOn)} aria-pressed={soundOn}>{soundOn ? L("Sound on", "শব্দ চালু") : L("Sound off", "শব্দ বন্ধ")}</button>
        <button className="hit link" onClick={onClose} aria-label={L("Close the book", "বই বন্ধ করুন")}><Cross /></button>
      </div>
    </div>
  );
}

/** The open pages lying flat, for browsers that cannot show the 3D book. */
export function FlatPages({ book, page }: { book: Book; page: number }) {
  const [, ready] = useState(false);
  useEffect(() => { void loadFonts().then(() => ready(true)); }, []);
  const first = ((page - 1) >> 1) * 2;
  return (
    <div className="fade pointer-events-none fixed inset-x-4 top-[var(--top)] z-20 flex h-[calc(100svh-var(--top)-100px)] items-center justify-center py-4" aria-hidden>
      {(isNarrow() ? [page - 1] : [first, first + 1]).map((i) => (
        <img key={i} src={pageDataURL(book, i, S.inscription)} alt="" className="fade h-full min-w-0 object-contain shadow-[10px_18px_36px_rgba(0,0,0,0.3)]" draggable={false} />
      ))}
    </div>
  );
}
