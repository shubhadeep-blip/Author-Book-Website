// ─── The heavy, narrow face of the Bengali titles, on a canvas ──────────────
// The site has this family in two widths. Safari, and with it every browser on an iPhone, leaves the word
// "condensed" out when a canvas asks for a typeface, and takes the wide one: titles were measured a quarter
// too long and stood off centre, and the ones printed in the books were the wrong letters. There the narrow
// face is given a name of its own: the same file from the same place, so nothing is fetched twice.

const pen = document.createElement("canvas").getContext("2d");
if (pen) pen.font = '800 condensed 20px "Anek Bangla"';
const DEAF = !!pen && !/condensed|75%/.test(pen.font);
let named = false;

/** The title face at `px`, as a canvas asks for it. */
export const titleFont = (px: number) => (named ? `800 ${px}px "Anek Bangla Title", "Anek Bangla"` : `800 condensed ${px}px "Anek Bangla"`);

/** Resolves once `titleFont` can be drawn with, or cannot be had. */
export const titleReady: Promise<unknown> = (async () => {
  if (!DEAF || !document.fonts) return;
  const from = document.querySelector<HTMLLinkElement>('link[href*="Anek+Bangla"][href*="@75,800"]')?.href;
  if (!from) return;
  try {
    const css = await (await fetch(from)).text();
    const sheet = document.createElement("style");
    sheet.textContent = css.replace(/(font-family:\s*)(['"])Anek Bangla\2/g, '$1"Anek Bangla Title"');
    document.head.append(sheet);
    await document.fonts.load('800 40px "Anek Bangla Title"', "অক্ষর Aa");
    named = true;
  } catch { /* the wide one is drawn narrower: see `Lettering.tsx` */ }
})();
