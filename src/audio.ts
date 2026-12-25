// Two small sounds made with Web Audio: a page turning, and the breath of static
// between two stations. Nothing plays until the visitor turns sound on.
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch { return null; }
}
function noise(ctx: AudioContext, seconds: number, shape: (t: number) => number) {
  const buffer = ctx.createBuffer(1, Math.round(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * shape(i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  return src;
}

export function playPageSound(enabled: boolean) {
  const ctx = enabled ? audio() : null;
  if (!ctx) return;
  const dur = 0.32, src = noise(ctx, dur, (t) => Math.sin(t * Math.PI) * (1 - t * 0.4));
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(500, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + dur * 0.7);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.16, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

let hiss: { gain: GainNode; filter: BiquadFilterNode } | null = null;
/** How far the needle is from a station: 0 on it, 1 halfway to the next. */
export function setStatic(enabled: boolean, off: number) {
  if (!enabled && !hiss) return;
  const ctx = audio();
  if (!ctx) return;
  if (!hiss) {
    const src = noise(ctx, 2, () => 1), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.loop = true;
    filter.type = "bandpass";
    filter.Q.value = 0.5;
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    hiss = { gain, filter };
  }
  hiss.gain.gain.setTargetAtTime(enabled ? off * off * 0.035 : 0, ctx.currentTime, 0.04);
  hiss.filter.frequency.setTargetAtTime(1400 + off * 1800, ctx.currentTime, 0.05);
}
