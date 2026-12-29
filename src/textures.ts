import * as THREE from "three";
import { FORMS, SITE, roomById, thickness, type Book } from "./site.config";
import { titleFont, titleReady } from "./faces";
import { digits } from "./i18n";
import { BOOK_H, isNarrow, type Stroke } from "./stageState";
import { COVERS, SWATCH, pulp, weave } from "./matter";
import { STAND_IN } from "./standIn";

// ─── The mark: a station on a radio dial ────────────────────────────────────
export const MARK = ["M3 10 V14", "M7.5 7.5 V16.5", "M12 2.5 V21.5", "M16.5 7.5 V16.5", "M21 10 V14"];

type Ctx = CanvasRenderingContext2D;

function drawMark(ctx: Ctx, x: number, y: number, size: number, color: string, lw = 1.6) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  for (const p of MARK) ctx.stroke(new Path2D(p));
  ctx.restore();
}

// ─── What the books are drawn from: typefaces and cover images ──────────────
/** Titles wear the same face here as on the rest of the site. */
const title = (px: number) => `${titleFont(px)}, system-ui, sans-serif`;
const TEXT = `"Noto Serif Bengali", Georgia, serif`;
const TEXT_EN = `"Geist", system-ui, sans-serif`;
const PLAIN = `"Anek Bangla", system-ui, sans-serif`;
const FACES = [`400 30px "Noto Serif Bengali"`, `400 20px "Anek Bangla"`, `400 22px "Geist"`];
/** Resolves once the faces drawn onto the books are available (or after a short wait). */
export function loadFonts(): Promise<unknown> {
  if (!document.fonts?.load) return Promise.resolve();
  return Promise.race([
    // a font arrives in parts, one per script: ask for Bengali as well as Latin
    titleReady.then(() => Promise.all([title(40), ...FACES].map((f) => document.fonts.load(f, "অক্ষর ৪৫ Aa").catch(() => null)))),
    new Promise((r) => setTimeout(r, 5000)),
  ]);
}

const images = new Map<string, HTMLImageElement>();
/** Loads a book's printed cover, so it can be drawn onto the book. */
export const loadCover = (b: Book) =>
  Promise.all([b.cover.front, b.cover.spine].filter((u): u is string => !!u).map(async (url) => {
    const img = new Image();
    img.src = url;
    try { await img.decode(); images.set(url, img); } catch { /* a designed cover stands in */ }
  }));

// ─── helpers ────────────────────────────────────────────────────────────────
/** A canvas of w × h drawing units, rendered at `k` pixels per unit. */
function cnv(w: number, h: number, k = 1): [HTMLCanvasElement, Ctx] {
  const c = document.createElement("canvas");
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const ctx = c.getContext("2d", { willReadFrequently: true })!; // kept in memory: quick to hand to the 3D stage
  ctx.scale(c.width / w, c.height / h);
  return [c, ctx];
}
let seed = 7;
function rnd() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
/** Drawing units to one scene unit, on covers and on pages. */
const ON_COVER = 84.6, ON_PAGE = 95;
/** Lays a swatch of cloth or paper over the whole canvas, at its true size. */
function lay(ctx: Ctx, swatch: HTMLCanvasElement, size: number, w: number, h: number, how: GlobalCompositeOperation, strength: number) {
  const p = ctx.createPattern(swatch, "repeat")!;
  p.setTransform(new DOMMatrix().scale(size / SWATCH));
  ctx.save();
  ctx.globalCompositeOperation = how;
  ctx.globalAlpha = strength;
  ctx.fillStyle = p;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
const isCloth = (b: Book) => b.binding === "hardcover";
/** The ground a spine or a back is printed on: woven cloth for a hardcover, plain card for a paperback. */
function ground(ctx: Ctx, w: number, h: number, book: Book) {
  ctx.fillStyle = book.cloth;
  ctx.fillRect(0, 0, w, h);
  if (isCloth(book)) lay(ctx, weave(), COVERS.weave * ON_COVER, w, h, "overlay", 0.6);
}
/** Corners and edges that have been in and out of a bag: the print is a little rubbed. */
function rub(ctx: Ctx, w: number, h: number) {
  seed = 91;
  ctx.save();
  ctx.strokeStyle = "#fff";
  for (let i = 0; i < 150; i++) {
    const along = rnd(), len = 3 + rnd() * 16, near = Math.abs(along - 0.5) * 2; // worse towards the corners
    ctx.globalAlpha = 0.05 + 0.2 * near ** 6 * rnd();
    ctx.lineWidth = 0.6 + rnd() * 1.2;
    const side = Math.floor(rnd() * 3), d = rnd() * 1.6;
    ctx.beginPath();
    if (side === 0) { ctx.moveTo(w - d, along * h); ctx.lineTo(w - d, along * h + len); }
    else { const y = side === 1 ? d : h - d; ctx.moveTo(along * w, y); ctx.lineTo(along * w + len, y); }
    ctx.stroke();
  }
  ctx.restore();
}
function tex(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function wrapLines(ctx: Ctx, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const w of para.split(/\s+/)) {
      const test = line ? line + " " + w : w;
      if (line && ctx.measureText(test).width > maxW) {
        out.push(line);
        line = w;
      } else line = test;
    }
    if (line) out.push(line);
  }
  return out;
}
function wrapText(ctx: Ctx, text: string, x: number, y: number, maxW: number, lh: number, maxLines = 999) {
  const lines = wrapLines(ctx, text, maxW).slice(0, maxLines);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  return y + lines.length * lh;
}
/** The largest size, up to `size`, at which one line of text fits. */
function fit(ctx: Ctx, text: string, font: (px: number) => string, size: number, maxW: number) {
  ctx.font = font(size);
  const w = ctx.measureText(text).width;
  const s = w > maxW ? (size * maxW) / w : size;
  ctx.font = font(s);
  return s;
}
/** Fills the rectangle with the picture, cropping what does not fit. */
function fill(ctx: Ctx, img: HTMLImageElement, w: number, h: number) {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
}

// ─── Covers ─────────────────────────────────────────────────────────────────
const CW = 640, CH = 952, PAD = 46;

function coverCanvas(book: Book, k = isNarrow() ? 1 : 1.4): HTMLCanvasElement {
  const [c, ctx] = cnv(CW, CH, k);
  const img = images.get(book.cover.front);
  if (img) {
    fill(ctx, img, CW, CH);
    rub(ctx, CW, CH);
    return c;
  }
  // a plain designed cover, until the real one arrives
  ground(ctx, CW, CH, book);
  ctx.fillStyle = book.foil;
  ctx.font = title(92);
  wrapText(ctx, book.title.bn, PAD, 150, CW - PAD * 2, 104, 5);
  ctx.font = `400 30px ${PLAIN}`;
  ctx.fillText(SITE.author.bn, PAD, CH - 60);
  return c;
}

/** On cloth, lettering is stamped in foil: green says how rough a point is, blue how metallic. */
const FOIL = { cloth: "rgb(0,244,0)", foil: "rgb(0,84,150)" };
type Coat = "colour" | "foil";

const SH = 960; // a spine's height in drawing units
function spineCanvas(book: Book, coat: Coat, k = isNarrow() ? 1.2 : 1.6): HTMLCanvasElement {
  const H = SH, W = (H * thickness(book)) / BOOK_H; // true proportions, so type is never stretched
  const [c, ctx] = cnv(W, H, k);
  const img = book.cover.spine ? images.get(book.cover.spine) : undefined;
  if (img) {
    fill(ctx, img, W, H);
    return c;
  }
  if (coat === "colour") ground(ctx, W, H, book);
  else { ctx.fillStyle = FOIL.cloth; ctx.fillRect(0, 0, W, H); }
  ctx.fillStyle = coat === "colour" ? book.foil : FOIL.foil;
  if (isCloth(book)) for (const y of [22, H - 28]) { ctx.fillRect(0, y, W, 2.6); ctx.fillRect(0, y + 6, W, 1); } // rules at the head and tail
  ctx.translate(W / 2, 0);
  ctx.rotate(Math.PI / 2);
  ctx.textBaseline = "middle";
  ctx.font = `400 22px ${PLAIN}`;
  ctx.textAlign = "left";
  ctx.fillText(SITE.author.bn, 52, 2);
  ctx.textAlign = "right";
  ctx.font = `400 19px ${PLAIN}`;
  ctx.fillText(book.publisher.bn, H - 52, 2);
  ctx.textAlign = "center";
  fit(ctx, book.title.bn, title, Math.min(74, W * 0.62), 500);
  ctx.fillText(book.title.bn, 472, 2);
  return c;
}

/** The same spine for the page itself, `px` high. */
export const drawSpine = (b: Book, px: number) => spineCanvas(b, "colour", px / SH);

/** The real backs are not to hand, so this is a plain one of our own that says what the book is. */
function backCanvas(book: Book, coat: Coat): HTMLCanvasElement {
  const [c, ctx] = cnv(CW, CH, coat === "foil" ? 0.6 : isNarrow() ? 0.9 : 1.3);
  if (coat === "colour") ground(ctx, CW, CH, book);
  else { ctx.fillStyle = FOIL.cloth; ctx.fillRect(0, 0, CW, CH); }
  ctx.fillStyle = coat === "colour" ? book.foil : FOIL.foil;
  ctx.font = `400 34px ${TEXT}`;
  const y = wrapText(ctx, book.hook.bn, PAD, 116, CW - PAD * 2, 56, 5);
  ctx.font = `400 23px ${TEXT}`;
  if (coat === "colour") wrapText(ctx, book.synopsis.bn, PAD, y + 34, CW - PAD * 2, 41, 14); // ink, not foil: it is small
  ctx.font = `400 20px ${PLAIN}`;
  ctx.fillText(`${book.publisher.bn}, ${digits(book.year, "bn")}`, PAD, CH - 50);
  if (coat === "colour") rub(ctx, CW, CH);
  return c;
}

/** Running stitch, as on a kantha: rows of short threads, each row a little out of step. */
function drawEndpaper(ctx: Ctx, book: Book, w: number, h: number) {
  const room = roomById(book.room);
  ctx.fillStyle = room.bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = room.ink;
  ctx.lineCap = "round";
  ctx.lineWidth = 2.6;
  ctx.globalAlpha = 0.5;
  const cx = w / 2, cy = h * 0.46;
  for (let r = 26, i = 0; r < Math.hypot(cx, h - cy) + 30; r += 25, i++) {
    ctx.setLineDash([12, 12]);
    ctx.lineDashOffset = i * 9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 1.06, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}
function endpaperCanvas(book: Book): HTMLCanvasElement {
  const [c, ctx] = cnv(CW, CH, 0.8);
  drawEndpaper(ctx, book, CW, CH);
  if (isCloth(book)) { // the covering is folded over the boards and shows around the paper
    ctx.strokeStyle = book.cloth;
    ctx.lineWidth = 26;
    ctx.strokeRect(0, 0, CW, CH);
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(13.5, 13.5, CW - 27, CH - 27);
  }
  return c;
}

/** Two threads, one light and one dark, wound over the band at the head of a hardcover. */
function bandCanvas(book: Book): HTMLCanvasElement {
  const [c, ctx] = cnv(8, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = "#F1E7D2";
    ctx.fillRect(0, y, 8, 8);
    ctx.fillStyle = book.cloth;
    ctx.fillRect(0, y + 8, 8, 8);
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(0, y, 8, 1.5);
    ctx.fillRect(0, y + 8, 8, 1.5);
  }
  return c;
}

// ─── Book pages ─────────────────────────────────────────────────────────────
export interface Side {
  kind: "endpaper" | "title" | "imprint" | "sample" | "end";
  folio?: number;
}

/**
 * No sample is approved yet. The pages are set with a story that is free to use, by
 * another writer and signed with that writer's name, so nothing here passes for his.
 */
const SAMPLE = 4;
const SIDES: Side[] = [
  { kind: "endpaper" }, { kind: "title" }, { kind: "imprint" },
  ...Array.from({ length: SAMPLE }, (_, i): Side => ({ kind: "sample", folio: i + 1 })),
  { kind: "end" },
];
export const FOLIOS = SIDES.length;
export const SPREADS = Math.ceil(FOLIOS / 2);
export const TITLE_PAGE = 2;

const PW = 700, PH = 1060, MX = 84;
const PAPER = "#FBF6E9", TYPE = "#2A241E", FAINT = "rgba(42,36,30,0.72)";

/** A bare leaf: warm, fibrous, and a shade darker where hands and air have reached it. */
let leafSheet: HTMLCanvasElement | undefined;
function sheet(): HTMLCanvasElement {
  if (leafSheet) return leafSheet;
  const [c, ctx] = cnv(PW, PH);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, PW, PH);
  lay(ctx, pulp(), COVERS.pulp * ON_PAGE, PW, PH, "multiply", 0.09);
  for (const [x0, y0, x1, y1] of [[0, 0, 60, 0], [PW, 0, PW - 60, 0], [0, 0, 0, 70], [0, PH, 0, PH - 70]]) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "rgba(156,118,62,0.13)");
    g.addColorStop(1, "rgba(156,118,62,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, PW, PH);
  }
  return (leafSheet = c);
}

/** The stand-in story, broken into justified pages once the typeface is known. */
interface Line { words: string[]; indent: boolean; last: boolean }
const BODY = { size: 27, lh: 44, indent: 38, first: 480, top: 118, foot: PH - 128 };
let story: Line[][] | undefined;
function setStory(ctx: Ctx): Line[][] {
  if (story) return story;
  ctx.font = `400 ${BODY.size}px ${TEXT}`;
  const lines: Line[] = [], space = ctx.measureText(" ").width;
  for (const para of STAND_IN) {
    let words: string[] = [], w = BODY.indent, indent = true;
    for (const word of para.split(" ")) {
      const ww = ctx.measureText(word).width;
      if (words.length && w + ww > PW - MX * 2) { lines.push({ words, indent, last: false }); words = []; w = 0; indent = false; }
      words.push(word);
      w += ww + space;
    }
    lines.push({ words, indent, last: true });
  }
  story = [];
  for (let n = 0; n < SAMPLE; n++) story.push(lines.splice(0, Math.floor((BODY.foot - (n ? BODY.top : BODY.first)) / BODY.lh) + 1));
  return story;
}

function pageCanvas(book: Book, side: Side, inscription: string): HTMLCanvasElement {
  const [c, ctx] = cnv(PW, PH, isNarrow() ? 1.3 : 1.6);
  if (side.kind === "endpaper") {
    drawEndpaper(ctx, book, PW, PH);
    return c;
  }
  ctx.drawImage(sheet(), 0, 0, PW, PH);
  // the print on the other side of the leaf shows through, back to front
  const i = SIDES.indexOf(side), other = SIDES[i % 2 ? i + 1 : i - 1];
  if (other && other.kind !== "endpaper") {
    const [g, gx] = cnv(PW, PH, 0.6);
    print(gx, book, other, "");
    ctx.save();
    ctx.globalAlpha = 0.055;
    ctx.translate(PW, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(g, 0, 0, PW, PH);
    ctx.restore();
  }
  print(ctx, book, side, inscription);
  return c;
}

/** Everything that is ink. */
function print(ctx: Ctx, book: Book, side: Side, inscription: string) {
  ctx.fillStyle = TYPE;
  if (side.kind === "title") {
    ctx.textAlign = "center";
    ctx.font = title(88);
    let y = wrapText(ctx, book.title.bn, PW / 2, 230, PW - 150, 100, 3);
    ctx.font = `500 36px ${TEXT_EN}`;
    y = wrapText(ctx, book.title.en, PW / 2, y - 22, PW - 150, 42, 2);
    ctx.font = `400 30px ${PLAIN}`;
    ctx.fillText(SITE.author.bn, PW / 2, y + 36);
    if (inscription) {
      ctx.textAlign = "left";
      ctx.font = `400 34px ${TEXT}`;
      wrapText(ctx, inscription, MX + 20, 620, PW - MX * 2 - 40, 56, 5);
      // where his real signature would be printed from a scan
      ctx.strokeStyle = FAINT;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(PW - MX - 270, 900);
      ctx.lineTo(PW - MX - 20, 900);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = FAINT;
      ctx.textAlign = "center";
      ctx.font = `400 21px ${PLAIN}`;
      ctx.fillText("এখানে ওঁর সই / his signature", PW - MX - 145, 932);
    } else {
      drawMark(ctx, PW / 2 - 26, 850, 52, TYPE, 1.3);
      ctx.font = `400 23px ${PLAIN}`;
      ctx.fillText(`${book.publisher.bn}, ${digits(book.year, "bn")}`, PW / 2, 964);
    }
  } else if (side.kind === "imprint") {
    ctx.font = `400 24px ${TEXT}`;
    const rows = [
      [book.title.bn, book.title.en],
      [FORMS[book.form].bn, FORMS[book.form].en],
      [book.publisher.bn, book.publisher.en],
      [`${digits(book.pages, "bn")} পাতা`, `${book.pages} pages`],
      ...(book.isbn ? [["ISBN", book.isbn]] : []),
    ];
    rows.forEach(([a, b], i) => {
      const y = PH - 90 - (rows.length - 1 - i) * 96;
      ctx.fillStyle = TYPE;
      fit(ctx, a, (px) => `400 ${px}px ${TEXT}`, 27, PW - MX * 2);
      ctx.fillText(a, MX, y - 34);
      ctx.fillStyle = FAINT;
      fit(ctx, b, (px) => `400 ${px}px ${TEXT_EN}`, 22, PW - MX * 2);
      ctx.fillText(b, MX, y);
    });
  } else if (side.kind === "sample") {
    const n = side.folio!, page = setStory(ctx)[n - 1];
    if (n === 1) {
      ctx.font = title(60);
      const y = wrapText(ctx, "আপনার প্রথম পাতা এখানে বসবে", MX, 190, PW - MX * 2, 70, 3);
      ctx.font = `400 26px ${TEXT_EN}`;
      ctx.fillStyle = FAINT;
      wrapText(ctx, "Your first page goes here.", MX, y, PW - MX * 2, 40, 2);
      ctx.font = `400 21px ${PLAIN}`;
      wrapText(ctx, "ততদিন: রবীন্দ্রনাথ ঠাকুরের “ক্ষুধিত পাষাণ”", MX, y + 66, PW - MX * 2, 34, 2);
      ctx.fillStyle = TYPE;
    }
    ctx.font = `400 ${BODY.size}px ${TEXT}`;
    page.forEach(({ words, indent, last }, i) => {
      const y = (n === 1 ? BODY.first : BODY.top) + i * BODY.lh, from = MX + (indent ? BODY.indent : 0);
      if (last) { ctx.fillText(words.join(" "), from, y); return; }
      const widths = words.map((w) => ctx.measureText(w).width);
      const gap = (PW - MX - from - widths.reduce((a, b) => a + b, 0)) / Math.max(1, words.length - 1);
      let x = from;
      words.forEach((w, k) => { ctx.fillText(w, x, y); x += widths[k] + gap; });
    });
    ctx.fillStyle = FAINT;
    ctx.font = `400 21px ${PLAIN}`;
    ctx.fillText("নমুনা লেখা: রবীন্দ্রনাথ ঠাকুর, “ক্ষুধিত পাষাণ”", MX, PH - 62);
    ctx.textAlign = "right";
    ctx.fillText(digits(n, "bn"), PW - MX, PH - 62);
  } else {
    ctx.font = title(60);
    const y = wrapText(ctx, "নমুনা এখানেই শেষ, দৃশ্যের ঠিক মাঝখানে।", MX, 330, PW - MX * 2, 72, 4);
    ctx.font = `400 28px ${TEXT_EN}`;
    ctx.fillStyle = FAINT;
    wrapText(ctx, "The sample stops here, in the middle of a scene. 8 to 12 pages works best.", MX, y + 14, PW - MX * 2, 44, 4);
  }
}

/** One visible page of the open book: printed page plus highlighter. */
export class PageSurface {
  readonly texture: THREE.CanvasTexture;
  private ctx: Ctx;
  private key = "";
  constructor() {
    const [c, ctx] = cnv(PW, PH, isNarrow() ? 1.3 : 1.6);
    this.ctx = ctx;
    this.texture = tex(c);
  }
  paint(book: Book, index: number, inscription: string, strokes: Stroke[], live: number) {
    const side = SIDES[index];
    const spread = index >> 1, where = index % 2 ? "r" : "l";
    const mine = strokes.filter((s) => s.spread === spread && s.side === where);
    const insc = side?.kind === "title" ? inscription : "";
    const key = `${book.slug}|${index}|${insc}|${mine.length}|${mine.length ? live : 0}`;
    if (key === this.key) return;
    this.key = key;
    const { ctx } = this;
    if (side) ctx.drawImage(page(book, side, insc), 0, 0, PW, PH);
    else {
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, PW, PH);
    }
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.lineWidth = 34;
    ctx.lineJoin = "round";
    ctx.lineCap = "square";
    for (const s of mine) {
      ctx.strokeStyle = s.color === "pink" ? "#FFA9CB" : "#FFE873";
      ctx.beginPath();
      s.points.forEach((p, i) => (i ? ctx.lineTo(p.x * PW, p.y * PH) : ctx.moveTo(p.x * PW, p.y * PH)));
      ctx.stroke();
    }
    ctx.restore();
    this.texture.needsUpdate = true;
  }
  dispose() {
    this.texture.dispose();
  }
}

// ─── Caches ─────────────────────────────────────────────────────────────────
const cache = new Map<string, THREE.CanvasTexture>();
function cached(key: string, make: () => HTMLCanvasElement): THREE.CanvasTexture {
  let t = cache.get(key);
  if (!t) cache.set(key, (t = tex(make())));
  return t;
}
export const coverTexture = (b: Book) => cached("cov" + b.slug, () => coverCanvas(b));
export const spineTexture = (b: Book) => cached("spn" + b.slug, () => spineCanvas(b, "colour"));
export const backTexture = (b: Book) => cached("bak" + b.slug, () => backCanvas(b, "colour"));
const plain = (t: THREE.CanvasTexture) => { t.colorSpace = THREE.NoColorSpace; return t; };
export const spineFoil = (b: Book) => plain(cached("spf" + b.slug, () => spineCanvas(b, "foil")));
export const backFoil = (b: Book) => plain(cached("baf" + b.slug, () => backCanvas(b, "foil")));
export const bandTexture = (b: Book) => cached("bnd" + b.slug, () => bandCanvas(b));
/** The spine is a print of the real one, not cloth and foil. */
export const printedSpine = (b: Book) => !!b.cover.spine && images.has(b.cover.spine);
export const endpaperTexture = (b: Book) => cached("end" + (isCloth(b) ? b.slug : b.room), () => endpaperCanvas(b));
/** All that is drawn for a book, a piece to a call. Its printed cover has to be loaded first. */
export const artOf = (b: Book) => [
  coverTexture, spineTexture, backTexture, endpaperTexture,
  ...(isCloth(b) ? [backFoil, bandTexture, ...(printedSpine(b) ? [] : [spineFoil])] : []),
].map((draw) => () => draw(b));

/** Draws a book's pages a little at a time, so that turning them never has to wait. */
export function printAhead(b: Book): () => void {
  const todo = [...SIDES];
  let t = 0;
  const next = () => {
    const side = todo.shift();
    if (!side) return;
    page(b, side, "");
    t = window.setTimeout(next, 60);
  };
  t = window.setTimeout(next, 1300);
  return () => clearTimeout(t);
}

const pages = new Map<string, HTMLCanvasElement>();
function page(book: Book, side: Side, inscription: string) {
  if (inscription) return pageCanvas(book, side, inscription); // changes with every keystroke, so not kept
  const key = `${book.slug}|${side.kind}|${side.folio ?? ""}`;
  let c = pages.get(key);
  if (!c) {
    if (pages.size > 24) pages.clear(); // three books' worth is plenty
    pages.set(key, (c = pageCanvas(book, side, "")));
  }
  return c;
}

const urls = new Map<string, string>();
/** A printed page as a picture, for browsers that cannot show the 3D book. */
export function pageDataURL(b: Book, i: number, inscription = ""): string {
  const side = SIDES[i];
  if (!side) return "";
  const key = `${b.slug}|${i}|${inscription}`;
  let u = urls.get(key);
  if (!u) urls.set(key, (u = pageCanvas(b, side, inscription).toDataURL("image/jpeg", 0.92)));
  return u;
}
