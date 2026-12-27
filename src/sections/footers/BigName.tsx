import { useRef } from "react";
import { useReducedMotion } from "motion/react";
import { SITE } from "../../site.config";
import { smoother } from "../../motion";
import { useLang } from "../../i18n";
import { EmailForm } from "../../components/Chrome";
import Lettering from "../../components/Lettering";
import { useScrub } from "../../components/Reveal";
import { Notes, useLetter } from "./shared";

/** The footer the site had until 27 December 2026, kept as it was: a letter when there is news, his name as large as it will go, and the small print. */
export default function BigName() {
  const { lang, pick } = useLang(), still = useReducedMotion(), letter = useLetter();
  const wrap = useRef<HTMLElement>(null), name = useRef<HTMLDivElement>(null);
  useScrub(wrap, ["start end", "end end"], (p) => {
    if (name.current) name.current.style.transform = still ? "" : `translate3d(0, ${((1 - smoother(0.2, 1, p)) * 60).toFixed(2)}%, 0)`;
  });
  return (
    <footer ref={wrap} id="footer" data-ground="footer" className="sec !pb-10" data-block>
      <EmailForm id="news" {...letter} />
      <div className="footer-name"><div ref={name}><Lettering lang={lang} tall={0.52} text={pick(SITE.author).replace(" ", "\u00a0")} /></div></div>
      <Notes className="footer-notes" />
    </footer>
  );
}
