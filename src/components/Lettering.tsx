import { useLayoutEffect, useRef, useState } from "react";
import { titleFont, titleReady } from "../faces";

// as in .lettering: the space between words and, for each script, the line and what is kept free
// under the last line for whatever hangs there
const SPACE = 0.11;
const FIT = { bn: { line: 1.08, tail: 0.16 }, en: { line: 0.94, tail: 0.16 } };
/** The title face of the script `text` is in, as a canvas asks for it. */
export const titleFace = (px: number, text = "\u0995") => (/[\u0980-\u09ff]/.test(text) ? titleFont(px) : `500 ${px}px "Geist"`);

/** Widths of the words at 1px, measured in the real typeface. */
const known = new Map<string, number>();
let ruler: HTMLSpanElement | null = null;
export function widthOf(word: string, lang: string) {
  const key = `${lang}|${word}`;
  let w = known.get(key);
  if (w === undefined) {
    if (!ruler) {
      ruler = document.createElement("span");
      ruler.className = "lettering";
      ruler.style.cssText = "position:absolute;font-size:100px;white-space:nowrap";
      // boxed in: a long word at this size would make the whole page wider on a phone
      const box = document.createElement("div");
      box.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;visibility:hidden";
      box.setAttribute("aria-hidden", "true");
      box.append(ruler);
      document.body.append(box);
    }
    ruler.lang = lang;
    ruler.textContent = word;
    w = ruler.offsetWidth / 100;
    known.set(key, w);
  }
  return w;
}

/** A canvas may have a word in a wider face than the page has (see `faces.ts`): how much narrower it is to be drawn. */
function squeezeOf(pen: CanvasRenderingContext2D, word: string, px: number, lang: string) {
  const k = (widthOf(word, lang) * px) / (pen.measureText(word).width || 1);
  return Math.abs(k - 1) > 0.008 && k > 0.5 && k < 1.5 ? k : 1;
}

/** How far right of its own starting point a word's ink begins, at 1px: every line is moved by
    this much, so that letters of different shapes still stand on one edge. */
const edges = new Map<string, number>();
let pen: CanvasRenderingContext2D | null = null;
function edgeOf(word: string, lang: string) {
  const key = `${lang}|${word}`;
  let e = edges.get(key);
  if (e === undefined) {
    pen ??= document.createElement("canvas").getContext("2d");
    if (!pen) return 0;
    pen.font = titleFace(100, word);
    e = (-pen.measureText(word).actualBoundingBoxLeft / 100) * squeezeOf(pen, word, 100, lang);
    edges.set(key, e);
  }
  return e;
}

/** How far apart two Bengali lines have to stand, at 1px, for the marks above the lower one to
    stay clear of the tails of the upper one: read from the ink itself, column by column. */
const clearances = new Map<string, number>();
let plate: CanvasRenderingContext2D | null = null;
const EM = 40, WIDE = 640, HIGH = 130, BASE = 70, AIR = 0.1;
const plateOf = (text?: string) => {
  plate ??= Object.assign(document.createElement("canvas"), { width: WIDE, height: HIGH }).getContext("2d", { willReadFrequently: true });
  if (plate) plate.font = titleFace(EM, text);
  return plate;
};
function inkOf(line: string, foot: boolean) {
  const pen = plate!;
  pen.clearRect(0, 0, WIDE, HIGH);
  // word by word, each where the page has it: there the space may come from another typeface, and not every canvas can be told how wide it is
  const start = 4 - edgeOf(line.split(" ")[0], "bn") * EM;
  line.split(" ").forEach((word, i, words) => {
    const before = i ? widthOf(words.slice(0, i + 1).join(" "), "bn") - widthOf(word, "bn") : 0;
    pen.setTransform(squeezeOf(pen, word, EM, "bn"), 0, 0, 1, start + before * EM, 0);
    pen.fillText(word, 0, BASE);
  });
  pen.setTransform(1, 0, 0, 1, 0, 0);
  const { data } = pen.getImageData(0, 0, WIDE, HIGH), found = new Int16Array(WIDE).fill(foot ? -999 : 999);
  for (let x = 0; x < WIDE; x++) {
    for (let i = 0; i < HIGH; i++) {
      const y = foot ? HIGH - 1 - i : i;
      if (data[(y * WIDE + x) * 4 + 3] > 60) { found[x] = y; break; }
    }
  }
  return found;
}
export function clearanceOf(above: string, below: string) {
  const key = `${above}|${below}`;
  let c = clearances.get(key);
  if (c === undefined) {
    if (!plateOf()) return 0;
    const feet = inkOf(above, true), heads = inkOf(below, false);
    let most = 0;
    for (let x = 3; x < WIDE - 3; x++) for (let k = -3; k <= 3; k++) most = Math.max(most, feet[x] - heads[x + k]);
    c = most / EM + AIR;
    clearances.set(key, c);
  }
  return c;
}

/** The ink of a Bengali line at 1px: how high it stands, how far its middle is from the middle of
    its box, and, at each step across from the middle of the ink, how far it reaches over its foot
    and under it. Letters end at 0; signs hang below that. */
export function outlineOf(line: string) {
  const feet: { x: number; low: number }[] = [], heads: { x: number; high: number }[] = [];
  if (!plateOf(line)) return { up: 1, middle: 0, feet, heads };
  const left = edgeOf(line.split(" ")[0], "bn") - widthOf(line, "bn") / 2;
  inkOf(line, true).forEach((y, x) => { if (y > -999) feet.push({ x: left + (x - 3.5) / EM, low: (y + 1 - BASE) / EM }); });
  inkOf(line, false).forEach((y, x) => { if (y < 999) heads.push({ x: left + (x - 3.5) / EM, high: (BASE - y) / EM }); });
  const middle = feet.length ? (feet[0].x + feet[feet.length - 1].x) / 2 : 0;
  for (const at of [...feet, ...heads]) at.x -= middle;
  return { up: plate!.measureText(line).actualBoundingBoxAscent / EM, middle, feet, heads };
}

// typefaces arrive in pieces, some of them late: whatever was measured without them is measured again
const waiting = new Set<() => void>();
const again = () => {
  known.clear();
  edges.clear();
  clearances.clear();
  waiting.forEach((measure) => measure());
};
document.fonts?.addEventListener("loadingdone", again);
void titleReady.then(again);
/** Calls back whenever a typeface has arrived. Returns how to stop. */
export function onFonts(measure: () => void) {
  waiting.add(measure);
  return () => { waiting.delete(measure); };
}

/** Of every way to break the words into lines, the one that can be set largest. */
function set(words: string[], lang: string, w: number, h: number) {
  const wide = words.map((x) => widthOf(x, lang));
  const fit = lang === "bn" ? FIT.bn : FIT.en;
  let best = { size: 0, line: fit.line, lines: [{ text: words.join(" "), edge: 0 }] };
  for (let cuts = 0; cuts < 1 << (words.length - 1); cuts++) {
    const lines: string[][] = [[]], widths = [0];
    words.forEach((word, i) => {
      if (i && cuts & (1 << (i - 1))) { lines.push([]); widths.push(0); }
      const at = lines.length - 1;
      widths[at] += wide[i] + (lines[at].length ? SPACE : 0);
      lines[at].push(word);
    });
    const across = w / Math.max(...widths.map((x, i) => x - edgeOf(lines[i][0], lang)));
    let line = fit.line, size = Math.min(across, h / (lines.length * line + fit.tail));
    if (size <= best.size) continue;
    if (lang === "bn") {
      for (let i = 1; i < lines.length; i++) line = Math.max(line, clearanceOf(lines[i - 1].join(" "), lines[i].join(" ")));
      size = Math.min(across, h / (lines.length * line + fit.tail));
    }
    if (size > best.size) best = { size, line: Math.ceil(line * 100 - 1e-6) / 100, lines: lines.map((l) => ({ text: l.join(" "), edge: edgeOf(l[0], lang) })) };
  }
  return best;
}

/**
 * A title or headline as a poster sets it: as large as its box allows, breaking wherever that
 * makes it largest. `tall` is the most it may take of the window's height; without it, the
 * lettering fills the height its box already has. Words held by a no-break space stay together.
 */
export default function Lettering({ text, lang, tall, as: Tag = "p", className = "" }: {
  text: string;
  lang: string;
  tall?: number;
  as?: "p" | "h1" | "h2";
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState({ size: 0, line: 0, lines: [{ text, edge: 0 }] });
  useLayoutEffect(() => {
    let gone = false;
    const measure = () => {
      const el = box.current;
      if (!el || gone || !el.clientWidth) return;
      const next = set(text.split(" "), lang, el.clientWidth, tall ? window.innerHeight * tall : el.clientHeight);
      next.size = Math.floor(next.size);
      setNow((v) => (JSON.stringify(v) === JSON.stringify(next) ? v : next));
    };
    measure();
    const see = new ResizeObserver(measure);
    see.observe(box.current!);
    waiting.add(measure);
    void document.fonts?.load(titleFace(40, text), text).catch(() => {});
    return () => { gone = true; waiting.delete(measure); see.disconnect(); };
  }, [text, lang, tall]);
  return (
    <div ref={box} className={className}>
      <Tag lang={lang} className="lettering" style={{ fontSize: now.size || undefined, lineHeight: now.line || undefined }}>
        {now.lines.map((l) => <span key={l.text} className="block" style={{ marginLeft: `${-l.edge}em` }}>{l.text} </span>)}
      </Tag>
    </div>
  );
}
