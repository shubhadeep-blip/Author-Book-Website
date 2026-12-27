import { useRef, type Ref } from "react";
import { isOnAir, useClock } from "../clock";
import sky from "../assets/night/sky.webp";
import star from "../assets/night/star.webp";
import trees from "../assets/night/trees.webp";
import { put, smoother } from "../motion";
import { clamp01 } from "../stageState";
import { useLang } from "../i18n";
import { Countdown, EmailForm } from "../components/Chrome";
import { Lines, PINNED_SCENE, useScrub, useStill } from "../components/Reveal";

/** The night itself: Gaganendranath Tagore's Evening Star, taken apart so that its sky, its star
    and its trees can each move at their own distance. */
export const Night = () => (
  <div className="tonight-window">
    <img className="night-sky" src={sky} width={1600} height={905} alt="" loading="lazy" draggable={false} />
    <img className="night-trees" src={trees} width={1600} height={457} alt="" loading="lazy" draggable={false} />
  </div>
);
export const Star = ({ at }: { at?: Ref<HTMLImageElement> }) => <img ref={at} className="night-star" src={star} width={356} height={287} alt="" loading="lazy" draggable={false} />;
/** The hours, as every place that names them says it. */
export const headline = (air: boolean, lang: string) =>
  air ? [lang === "bn" ? "দশটা বেজে গেছে।" : "It’s past ten."] : lang === "bn" ? ["গল্প খুলবে", "রাত দশটায়।"] : ["The story opens", "at ten."];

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
  return (
    <section ref={wrap} id="tonight" data-ground="tonight" data-rest={still ? undefined : 0.86} className="relative z-30" style={{ height: still ? undefined : "240svh" }} data-block>
      <div ref={stage} className="stage tonight">
        <Night />
        <div className="tonight-title">
          <Star at={star} />
          <Lines lines={headline(air, lang)} />
        </div>
        <div className="tonight-words">
          <p className="lead max-w-[30em]">{L("One free story at a time, open to everyone from ten at night to five in the morning, Kolkata time.", "একবারে একটাই গল্প, বিনামূল্যে, সবার জন্য। খোলা থাকে রাত দশটা থেকে ভোর পাঁচটা, কলকাতার সময়ে।")}</p>
          {air
            ? <a href="#/tonight" className="pill pill-ink">{L("Read tonight’s story", "আজকের গল্প পড়ুন")}</a>
            : <>
              <p className="title-1"><Countdown roll /></p>
              <EmailForm id="tonight-email" label={L("Asleep by ten? We’ll send it to you.", "দশটায় ঘুমিয়ে পড়েন? পাঠিয়ে দেব।")} button={L("Send it at ten", "দশটায় পাঠান")} done={L("Done. It will reach you at ten tonight.", "হয়ে গেছে। আজ রাত দশটায় পৌঁছে যাবে।")} />
            </>}
        </div>
      </div>
    </section>
  );
}
