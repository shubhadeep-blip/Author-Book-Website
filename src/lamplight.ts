// ─── The light at the pointer ───────────────────────────────────────────────
// Light this faint is only a few steps of brightness from its middle to its edge, and a CSS gradient
// shows each step as a ring. Here every point is rounded up or down by chance, so it fades to nothing.
const SIZE = 640;
type Rgb = [number, number, number];

function pool([r, g, b]: Rgb, strength: number): Promise<string | null> {
  const c = Object.assign(document.createElement("canvas"), { width: SIZE, height: SIZE }), pen = c.getContext("2d");
  if (!pen) return Promise.resolve(null);
  const image = pen.createImageData(SIZE, SIZE), d = image.data;
  for (let y = 0, i = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++, i += 4) {
    const u = (x + 0.5) / SIZE - 0.5, v = (y + 0.5) / SIZE - 0.5, rr = (u * u + v * v) * 4;
    if (rr >= 1) continue;
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
    d[i + 3] = Math.floor(255 * strength * Math.exp(-rr * 3.27) * (1 - rr) + Math.random());
  }
  pen.putImageData(image, 0, 0);
  return new Promise((done) => c.toBlob((blob) => done(blob && URL.createObjectURL(blob))));
}

let made: Promise<(string | null)[]> | null = null;
/** Lights the wide pool and the warmer one inside it. They are made once, the first time it is night. */
export function light(els: (HTMLElement | null)[]) {
  made ??= Promise.all([pool([254, 222, 178], 0.125), pool([255, 174, 88], 0.115)]);
  void made.then((urls) => els.forEach((el, i) => { if (el && urls[i]) el.style.backgroundImage = `url(${urls[i]})`; }));
}
