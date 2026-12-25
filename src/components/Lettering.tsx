import { useLayoutEffect, useRef, useState } from "react";

const LEADING = 1.04; // as in .lettering
const SPACE = 0.2;
const HANG = 0.045; // kept free at the start of a Bengali line
const TAIL = 0.2; // and under the last line, for the vowel signs that hang there

/** Widths of the words at 1px, measured in the real typeface. */
const known = new Map<string, number>();
let ruler: HTMLSpanElement | null = null;
function widthOf(word: string, lang: string) {
  const key = `${lang}|${word}`;
  let w = known.get(key);
  if (w === undefined) {
    if (!ruler) {
      ruler = document.createElement("span");
      ruler.className = "lettering";
      ruler.style.cssText = "position:absolute;left:0;top:0;visibility:hidden;font-size:100px;white-space:nowrap;pointer-events:none";
      ruler.setAttribute("aria-hidden", "true");
      document.body.append(ruler);
    }
    ruler.lang = lang;
    ruler.textContent = word;
    w = ruler.offsetWidth / 100;
    known.set(key, w);
  }
  return w;
}

/** Of every way to break the words into lines, the one that can be set largest. */
function set(words: string[], lang: string, w: number, h: number) {
  const wide = words.map((x) => widthOf(x, lang));
  let best = { size: 0, lines: [words.join(" ")] };
  for (let cuts = 0; cuts < 1 << (words.length - 1); cuts++) {
    const lines: string[][] = [[]], widths = [0];
    words.forEach((word, i) => {
      if (i && cuts & (1 << (i - 1))) { lines.push([]); widths.push(0); }
      const at = lines.length - 1;
      widths[at] += wide[i] + (lines[at].length ? SPACE : 0);
      lines[at].push(word);
    });
    const size = Math.min(w / (Math.max(...widths) + (lang === "bn" ? HANG : 0)), h / (lines.length * LEADING + TAIL));
    if (size > best.size) best = { size, lines: lines.map((l) => l.join(" ")) };
  }
  return best;
}

/**
 * A title or headline as a poster sets it: as large as its box allows, breaking wherever that
 * makes it largest. `tall` is the most it may take of the window's height; without it, the
 * lettering fills the height its box already has.
 */
export default function Lettering({ text, lang, tall, as: Tag = "p", className = "" }: {
  text: string;
  lang: string;
  tall?: number;
  as?: "p" | "h1" | "h2";
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState({ size: 0, lines: [text] });
  useLayoutEffect(() => {
    let gone = false;
    const measure = () => {
      const el = box.current;
      if (!el || gone || !el.clientWidth) return;
      const next = set(text.split(" "), lang, el.clientWidth, tall ? window.innerHeight * tall : el.clientHeight);
      next.size = Math.floor(next.size);
      setNow((v) => (v.size === next.size && v.lines.join("|") === next.lines.join("|") ? v : next));
    };
    measure();
    const see = new ResizeObserver(measure);
    see.observe(box.current!);
    // measured again once the real typeface is here
    void document.fonts.load('800 40px "Anek Bangla"', text).then(() => {
      if (gone) return;
      for (const word of text.split(" ")) known.delete(`${lang}|${word}`);
      measure();
    }, () => {});
    return () => { gone = true; see.disconnect(); };
  }, [text, lang, tall]);
  return (
    <div ref={box} className={className}>
      <Tag lang={lang} className="lettering" style={{ fontSize: now.size || undefined }}>
        {now.lines.map((l) => <span key={l} className="block">{l} </span>)}
      </Tag>
    </div>
  );
}
