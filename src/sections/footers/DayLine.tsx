import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion, useSpring } from "motion/react";
import { CLOSES, OPENS, timeThere, useClock } from "../../clock";
import { sound } from "../../audio";
import { useLang } from "../../i18n";
import { put } from "../../motion";
import { EmailForm } from "../../components/Chrome";
import { Roll } from "../../components/Reveal";
import type { Lamp } from "../Footer";
import { useLetter } from "./shared";

const DAY = 1440, FROM = CLOSES * 60; // the line begins at five in the morning, when the night’s story closes
const TICKS = 96, STEP = 5;
const TEN = (OPENS * 60 - FROM) / DAY;
const minutesNow = () => { const [h, m] = timeThere().split(":").map(Number); return (h * 60 + m - FROM + DAY) % DAY; };

/** The day in Kolkata as a line, with the hand standing at the time it is there. Taken past ten, the light of the whole site goes down. */
export default function DayLine({ light, onLight }: Lamp) {
  const { lang, L, num } = useLang();
  const now = useClock(minutesNow), [held, setHeld] = useState<number | null>(null);
  const at = held ?? now, minute = (at + FROM) % DAY, h = Math.floor(minute / 60), m = Math.floor(minute % 60);
  const night = at / DAY >= TEN;

  const still = useReducedMotion();
  const line = useRef<HTMLDivElement>(null), hand = useSpring(at / DAY, { stiffness: 340, damping: 34 });
  const draw = useCallback((v: number) => {
    const el = line.current;
    if (!el) return;
    put(el, "--at", v.toFixed(5));
    const ticks = el.querySelectorAll<HTMLElement>(".day-tick");
    ticks.forEach((t, i) => {
      const d = (i / TICKS - v) * 24; // in hours: the ticks near the hand stand up to it
      put(t, "transform", `scaleY(${(1 + 2.6 * Math.exp(-(d * d) / 1.7)).toFixed(3)})`);
    });
  }, []);
  useLayoutEffect(() => { draw(hand.get()); return hand.on("change", draw); }, [draw, hand]);
  useEffect(() => { if (still) hand.jump(at / DAY); else hand.set(at / DAY); }, [at, hand, still]);

  const take = (v: number) => {
    const dark = v / DAY >= TEN;
    setHeld(v);
    if (dark !== night) sound.string(dark, true);
    if (dark !== (light === "night")) onLight(dark ? "night" : "day");
  };
  const release = () => { setHeld(null); onLight(null); };

  const part = h < 4 || h >= 20 ? L("at night", "রাত") : h < 12 ? L("in the morning", "সকাল") : h < 16 ? L("in the afternoon", "দুপুর") : L("in the evening", "সন্ধে");
  const time = `${h % 12 || 12}:${String(m).padStart(2, "0")}`;
  const hours = [{ at: 6, name: L("6 AM", "সকাল ৬") }, { at: 12, name: L("Noon", "দুপুর ১২") }, { at: 18, name: L("6 PM", "সন্ধে ৬") }, { at: OPENS, name: L("10 PM", "রাত ১০") }];
  return (
    <div className="hour">
      <p className="title-0 hour-says" data-held={held !== null || undefined}>{lang === "bn"
        ? <>কলকাতায় {held === null && "এখন "}{part} <Roll text={time} />।</>
        : <>{held === null && "It’s "}<Roll text={time} /> {part} in Kolkata.</>}</p>
      <div className="day">
        <div ref={line} className="day-line" data-night={night || undefined} aria-hidden>
          {Array.from({ length: TICKS + 1 }, (_, i) => <span key={i} className="day-tick" data-hour={i % 4 === 0 || undefined} data-dark={i / TICKS >= TEN || undefined} style={{ left: `${(i / TICKS) * 100}%` }} />)}
          <span className="day-hand"><span className="day-body" /></span>
        </div>
        <input
          type="range" min={0} max={DAY - STEP} step={STEP} value={Math.min(DAY - STEP, Math.round(at / STEP) * STEP)}
          onChange={(e) => take(Number(e.target.value))}
          aria-label={L("The hour in Kolkata", "কলকাতার সময়")} aria-valuetext={`${num(time)} ${part}`}
        />
        <div className="day-hours label" aria-hidden>{hours.map((x) => <span key={x.at} style={{ left: `${((x.at * 60 - FROM) / DAY) * 100}%` }}>{x.name}</span>)}</div>
      </div>
      <p className="hour-then bar">
        <a className="link-u inline-flex min-h-11 items-center" href="#/tonight">{night && held !== null ? L("This is when tonight’s story is open.", "এই সময়টায় আজকের গল্প খোলা থাকে।") : night ? L("Tonight’s story is open until five.", "আজকের গল্প খোলা, ভোর পাঁচটা পর্যন্ত।") : L("Tonight’s story opens at ten.", "আজকের গল্প খুলবে রাত দশটায়।")}</a>
        {held !== null && <button className="link-u min-h-11" onClick={release}>{L("Back to now", "এখনকার সময়ে ফিরুন")}</button>}
      </p>
      <EmailForm id="news" {...useLetter()} />
    </div>
  );
}
