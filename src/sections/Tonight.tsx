import { useEffect, useRef, type Ref } from "react";
import { sound } from "../audio";
import { isOnAir, useClock } from "../clock";
import sky from "../assets/night/sky.webp";
import star from "../assets/night/star.webp";
import trees from "../assets/night/trees.webp";
import { put, smoother } from "../motion";
import { clamp01 } from "../stageState";
import { useLang } from "../i18n";
import { EmailForm } from "../components/Chrome";
import { Lines, PINNED_SCENE, useScrub, useStill } from "../components/Reveal";
import Hours from "./Hours";

/** The night itself: Gaganendranath Tagore's Evening Star, taken apart so that its sky, its star
    and its trees can each move at their own distance. */
export const Night = () => (
  <div className="tonight-window">
    <img className="night-sky" src={sky} width={1600} height={905} alt="" loading="lazy" draggable={false} />
    <img className="night-trees" src={trees} width={1600} height={457} alt="" loading="lazy" draggable={false} />
  </div>
);
export const Star = ({ at }: { at?: Ref<HTMLImageElement> }) => <img ref={at} className="night-star" src={star} width={356} height={287} alt="" loading="lazy" draggable={false} />;
/** What this is, before the hour and after it. It has to be clear to somebody who sees nothing else. */
export const headline = (air: boolean, lang: string) =>
  air ? (lang === "bn" ? ["আজ রাতের গল্প", "এখন খোলা।"] : ["Tonight’s free story", "is open."]) : lang === "bn" ? ["বিনামূল্যে একটা গল্প,", "আজ রাত দশটায়।"] : ["A free story,", "tonight at 10."];
export function Reminder({ id }: { id: string }) {
  const { L } = useLang();
  return <EmailForm id={id} label={L("We’ll email you when it opens", "খুললে ইমেল করে জানাব")} button={L("Remind me", "মনে করিয়ে দিন")} done={L("Done. We’ll email you at 10 tonight.", "হয়ে গেছে। আজ রাত দশটায় ইমেল পাবেন।")} />;
}

/** Tonight's story, seen through an arched window that opens until the night fills the page. */
export default function TonightTeaser() {
  const { lang, L } = useLang();
  const air = useClock(isOnAir), still = useStill();
  const wrap = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), star = useRef<HTMLImageElement>(null);
  useScrub(wrap, PINNED_SCENE, (p) => {
    const el = stage.current!, open = still ? 1 : smoother(-0.12, 0.66, p), said = still ? 1 : smoother(0.44, 0.76, p);
    el.style.setProperty("--open", open.toFixed(4));
    el.style.setProperty("--said", said.toFixed(4));
    el.toggleAttribute("data-said", said > 0.02);
    // the star rises out of the trees beside the words, and only once it is above them crosses to its place
    const up = still ? 1 : clamp01((p - 0.06) / 0.72), rise = 1 - smoother(0, 0.74, up), cross = 1 - smoother(0.46, 1, up);
    put(star.current, "transform", cross ? `translate3d(${(-cross * 40).toFixed(2)}vw, ${(rise * 52).toFixed(2)}svh, 0) rotate(${(-cross * 200).toFixed(1)}deg) scale(${(1 - 0.5 * cross).toFixed(3)})` : "none");
    put(star.current, "opacity", (still ? 1 : smoother(0.08, 0.24, p)).toFixed(3));
  });
  // the night outside is heard as the window opens on it, and stays behind with it
  useScrub(wrap, ["start end", "end start"], (p) => sound.night(smoother(0.12, 0.5, p) * (1 - smoother(0.7, 0.94, p))));
  useEffect(() => () => sound.night(0), []);
  return (
    <section ref={wrap} id="tonight" data-ground="tonight" data-rest={still ? undefined : 0.86} className="relative z-30" style={{ height: still ? undefined : "calc(140svh + var(--win))" }} data-block>
      <div ref={stage} className="stage tonight">
        <Night />
        <div className="tonight-title">
          <Star at={star} />
          <Lines lines={headline(air, lang)} />
        </div>
        <div className="tonight-words">
          <p className="lead">{L("Every night, one whole story by Sayak is free to read here. No sign-up, and nothing to pay.", "রোজ রাতে এখানে সায়কের একটা গোটা গল্প বিনামূল্যে পড়া যায়। নাম লেখাতে হয় না, টাকাও লাগে না।")}</p>
          <Hours />
          {air ? <a href="#/tonight" className="pill pill-ink">{L("Read it now", "এখনই পড়ুন")}</a> : <Reminder id="tonight-email" />}
        </div>
      </div>
    </section>
  );
}
