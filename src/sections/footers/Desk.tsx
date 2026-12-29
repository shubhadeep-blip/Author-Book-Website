import { useEffect, useLayoutEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import { animate, useInView, useMotionValue, useReducedMotion } from "motion/react";
import { sound } from "../../audio";
import { useLang } from "../../i18n";
import { EmailForm, type SectionId } from "../../components/Chrome";
import { Arrow } from "../../components/Icons";
import type { Lamp } from "../Footer";
import { useScrub } from "../../components/Reveal";
import { SITE } from "../../site.config";
import { put, smoother } from "../../motion";
import him from "../../assets/him/sayak-aman.webp";
import wall from "../../assets/him/wall.webp"; // `scripts/wall.py`
import { Concept, Paintings, Station, useLetter } from "./shared";

const HANG = 62; // how far the string hangs below the shade, in the drawing
const LENGTH = 34, CLICKS = 20; // the most it can be drawn, and how far before the switch gives
const PLEATS = Array.from({ length: 11 }, (_, i) => (i + 1) / 12);

/**
 * He leans at his desk, his name beside him, and at the other end stands a lamp. They come together
 * from depths of their own as the page arrives. By day it is a flat poster. By night the room is dark,
 * and the lamp is the only light in it: it shows the bricks of the wall, and falls on his name from the right.
 *
 * The lamp has a string that can be taken hold of. Drawn far enough, the switch gives and
 * the whole site changes its light; let go, the string runs back and swings until it is still.
 */
export default function Desk({ light, onLight, onSection }: Lamp & { onSection: (id: SectionId) => void }) {
  const { L, lang, pick } = useLang();
  const still = useReducedMotion();
  const scene = useRef<HTMLDivElement>(null), back = useRef<HTMLSpanElement>(null), man = useRef<HTMLSpanElement>(null), front = useRef<HTMLSpanElement>(null);
  const [first, last] = pick(SITE.author).split(" ");
  useScrub(scene, ["start end", "end end"], (p) => {
    const k = still ? 0 : 1 - smoother(0.25, 1, p), w = window.innerWidth;
    put(back.current, "transform", `translate3d(${(k * w * 0.07).toFixed(1)}px, 0, 0)`); // his name comes from the far side: it never passes in front of his face
    put(man.current, "transform", `translate3d(${(k * w * -0.05).toFixed(1)}px, ${(k * 9).toFixed(2)}%, 0)`);
    put(front.current, "transform", `translate3d(${(k * w * 0.14).toFixed(1)}px, 0, 0)`);
  });
  const drawn = useMotionValue(0), angle = useMotionValue(0);
  const string = useRef<SVGGElement>(null), lamp = useRef<SVGGElement>(null), svg = useRef<SVGSVGElement>(null);
  const held = useRef<{ x: number; y: number; moved: boolean; heard: boolean; ready: boolean } | null>(null), busy = useRef(false), swallowed = useRef(false);
  const night = light === "night", now = useRef(night);
  useEffect(() => { now.current = night; }, [night]);
  // a switch, not a sunset: while this is in sight the room changes at once (at ten o'clock it still takes its time)
  const before = useRef(night);
  useLayoutEffect(() => {
    if (before.current === night) return;
    before.current = night;
    const r = scene.current!.getBoundingClientRect(), root = document.documentElement;
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    root.toggleAttribute("data-snap", true);
    const t = window.setTimeout(() => root.toggleAttribute("data-snap", false), 700);
    return () => { window.clearTimeout(t); root.toggleAttribute("data-snap", false); };
  }, [night]);

  useEffect(() => {
    const place = () => {
      const d = drawn.get(), a = angle.get();
      string.current?.setAttribute("transform", `rotate(${a.toFixed(2)} 246 170) translate(0 ${d.toFixed(2)})`);
      lamp.current?.setAttribute("transform", `rotate(${(d * 0.045 - a * 0.012).toFixed(3)} 200 330)`); // it gives a little towards the hand
    };
    place();
    const off = [drawn.on("change", place), angle.on("change", place)];
    return () => off.forEach((f) => f());
  }, [drawn, angle]);

  const click = () => {
    now.current = !now.current;
    onLight(now.current ? "night" : "day");
  };
  const release = () => {
    animate(drawn, 0, { type: "spring", stiffness: 520, damping: 15 });
    animate(angle, 0, { type: "spring", stiffness: 46, damping: 1.9, restDelta: 0.05 });
  };
  /** Pressed without being drawn, or from the keyboard: it is drawn for you. */
  const pull = async () => {
    if (busy.current) return;
    sound.string(!now.current, Boolean(still));
    if (still) { click(); return; }
    busy.current = true;
    await animate(drawn, LENGTH * 0.8, { duration: 0.15, ease: "easeOut" });
    click();
    angle.set(angle.get() + 0.01);
    animate(angle, 9, { duration: 0.12, ease: "easeOut" }).then(release);
    busy.current = false;
  };

  // the first time it is seen the string is still swinging a little: it can be touched
  const seen = useInView(svg, { once: true, amount: 0.7 });
  useEffect(() => {
    if (!seen || still) return;
    const c = animate(angle, 7, { duration: 0.5, ease: "easeInOut", delay: 0.5 });
    c.then(() => { if (!held.current) release(); });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, still]);

  const down = (e: PointerEvent<SVGElement>) => {
    if (still || busy.current || e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawn.stop(); angle.stop();
    held.current = { x: e.clientX, y: e.clientY, moved: false, heard: false, ready: true };
  };
  const move = (e: PointerEvent<SVGElement>) => {
    const h = held.current;
    if (!h) return;
    const k = 400 / (svg.current?.clientWidth || 400), dx = (e.clientX - h.x) * k, dy = (e.clientY - h.y) * k;
    if (Math.hypot(dx, dy) > 4) h.moved = true;
    if (!h.moved) return;
    if (!h.heard) { h.heard = true; sound.chain(); }
    const far = LENGTH * (1 - Math.exp(-Math.max(0, Math.hypot(dx * 0.5, HANG + dy) - HANG) / LENGTH)); // it draws harder the further it is out
    drawn.set(far);
    angle.set(Math.max(-38, Math.min(38, (Math.atan2(-dx, HANG + Math.max(-20, dy)) * 180) / Math.PI)));
    if (h.ready && far > CLICKS) { h.ready = false; sound.string(!now.current, true); click(); }
    if (far < CLICKS * 0.5) h.ready = true;
  };
  const up = () => {
    const h = held.current;
    held.current = null;
    if (!h?.moved) return; // a press: the button hears it
    swallowed.current = true;
    window.setTimeout(() => { swallowed.current = false; }, 0);
    if (!h.ready) sound.slack();
    release();
  };

  const letter = useLetter();
  return (
    <div className="desk" data-lit={night || undefined}>
      <div ref={scene} className="desk-scene">
      <p className="desk-him" lang={lang}>
        <span ref={man} className="desk-man" style={{ "--cut": `url(${him})` } as CSSProperties}><img src={him} width={848} height={1000} alt="" decoding="async" loading="lazy" draggable={false} /></span>
        <span className="desk-name">
          <span ref={back} className="lettering" data-t={first}>{first}</span>{" "}
          <span ref={front} className="lettering" data-t={last}>{last}</span>
        </span>
      </p>
      <div className="desk-lamp">
        <img className="desk-wall" src={wall} width={1710} height={665} alt="" decoding="async" loading="lazy" draggable={false} />
        <button className="desk-switch" onClick={() => { if (!swallowed.current) void pull(); }} aria-pressed={night} aria-label={L("Night mode", "রাতের আলো")}>
          <svg ref={svg} viewBox="0 0 400 340" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <defs>
              <radialGradient id="desk-round"><stop offset="0" stopColor="#ffd8a0" stopOpacity="0.32" /><stop offset="0.3" stopColor="#ffd090" stopOpacity="0.17" /><stop offset="0.62" stopColor="#ffc67e" stopOpacity="0.045" /><stop offset="1" stopColor="#ffbe70" stopOpacity="0" /></radialGradient>
              <linearGradient id="desk-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e9bf82" /><stop offset="0.55" stopColor="#f8dcae" /><stop offset="1" stopColor="#fff2d8" /></linearGradient>
              <clipPath id="desk-under"><rect x="60" y="170" width="380" height="240" /></clipPath>
            </defs>
            <circle className="desk-light" cx="200" cy="130" r="230" fill="url(#desk-round)" stroke="none" />
            <g ref={lamp}>
              <path d="M200 170 V322" strokeWidth="2.6" />
              <path d="M160 330 C162 324 176 321 200 321 C224 321 238 324 240 330 Z" fill="currentColor" strokeWidth="1" />
              <path className="desk-paper" d="M164 62 Q200 57 236 62 L284 166 Q200 177 116 166 Z" />
              <path className="desk-glow" d="M164 62 Q200 57 236 62 L284 166 Q200 177 116 166 Z" fill="url(#desk-shade)" stroke="none" />
              <g className="desk-pleats" strokeWidth="0.8">{PLEATS.map((k) => <path key={k} d={`M${(164 + 72 * k).toFixed(1)} ${(62 - 2.5 * Math.sin(Math.PI * k)).toFixed(1)} L${(116 + 168 * k).toFixed(1)} ${(166 + 5.5 * Math.sin(Math.PI * k)).toFixed(1)}`} />)}</g>
              <path d="M164 62 Q200 57 236 62 L284 166 Q200 177 116 166 Z" strokeWidth="1.8" />
              <g clipPath="url(#desk-under)">
                <g ref={string}>
                  <path d={`M246 120 V${170 + HANG}`} strokeWidth="0.9" opacity="0.7" />
                  <path d={`M246 120 V${170 + HANG - 6}`} strokeWidth="2.7" strokeDasharray="0 5.2" />
                  <path d={`M246 ${170 + HANG - 4} C241.5 ${170 + HANG + 4} 240 ${170 + HANG + 10} 246 ${170 + HANG + 12} C252 ${170 + HANG + 10} 250.5 ${170 + HANG + 4} 246 ${170 + HANG - 4} Z`} fill="currentColor" strokeWidth="1.2" />
                </g>
              </g>
            </g>
            <rect className="desk-hold" x="222" y="168" width="58" height="104" fill="transparent" stroke="none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
          </svg>
        </button>
        <p className="desk-says label" aria-hidden>{night ? L("Pull the string for day mode.", "দড়িটা টানলেই আবার দিন।") : L("Pull the string for night mode.", "দড়িটা টানলেই রাত।")}</p>
      </div>
      </div>
      <div className="desk-top">
        <EmailForm id="news" large {...letter} />
        <nav className="desk-links" aria-label={L("More on this site", "এই সাইটে আরও")}>
          <button className="act" onClick={() => onSection("shelf")}>{L("All the books", "সব বই")}</button>
          <button className="act" onClick={() => onSection("start")}>{L("Where to start", "কোথা থেকে শুরু")}</button>
          <button className="act" onClick={() => onSection("listen")}>{L("Audio stories", "অডিও গল্প")}</button>
          <a className="act" href="#/tonight">{L("Tonight’s free story", "আজ রাতের গল্প")}</a>
          <Station />
          <Paintings />
        </nav>
        <div className="desk-print label">
          <Concept />
          <button className="act" onClick={() => onSection("top")}><Arrow dir="up" /><span>{L("Back to the top", "উপরে ফিরুন")}</span></button>
        </div>
      </div>
    </div>
  );
}
