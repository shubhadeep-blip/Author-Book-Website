import { useRef, type CSSProperties } from "react";
import { SITE, bookBySlug } from "../site.config";
import { SCENES } from "../scenes";
import { smoother } from "../motion";
import { useLang } from "../i18n";
import type { Dedication } from "../components/DedicationForm";
import { Lines, PINNED_SCENE, useScrub, useStill } from "../components/Reveal";

/**
 * A signed copy. The book lies closed in the middle of the page and opens as it is scrolled,
 * and the words to either side move apart to make room for it. On its title page are two empty
 * lines, and what the reader types there is what he will write.
 */
export default function Signed({ value, onChange, onOpenBook, onGo }: {
  value: Dedication;
  onChange: (d: Dedication) => void;
  onOpenBook: (slug: string) => void;
  onGo: (y: number) => void;
}) {
  const { lang, L, num } = useLang();
  const still = useStill();
  const wrap = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null);
  const b = bookBySlug("kuashar-phool");
  useScrub(wrap, PINNED_SCENE, (p) => {
    const el = stage.current!, open = still ? 1 : smoother(0.04, 0.72, p);
    el.style.setProperty("--open", open.toFixed(4));
    el.style.setProperty("--ruled", (still ? 1 : smoother(0.62, 0.9, p)).toFixed(4));
    el.toggleAttribute("data-open", open > 0.6);
  });
  /** Reached with the keyboard before the book is open: open it. */
  const reveal = () => {
    const el = wrap.current!;
    if (!stage.current!.hasAttribute("data-open")) onGo(el.getBoundingClientRect().top + window.scrollY + (el.offsetHeight - window.innerHeight) * 0.9);
  };
  const left = (key: keyof Dedication, max: number) => <span className="folio-left" aria-hidden>{num(max - value[key].length)}</span>;
  return (
    <section ref={wrap} id="signed" data-ground="signed" data-rest={still ? undefined : 0.9} className="relative z-30" style={{ height: still ? undefined : "230svh" }} data-block>
      <div ref={stage} className="stage signed">
        <Lines className="side-title signed-title" lines={lang === "bn" ? ["ওঁর", "হাতের সই"] : ["Signed", "by him"]} />
        <div className="signed-words">
          <p className="lead">{L("Write who the book is for. He copies it in by hand, signs it, and it leaves within seven days.", "বইটা কার জন্য, এখানেই লিখুন। উনি নিজের হাতে লিখে সই করে দেবেন, সাত দিনের মধ্যে বই রওনা দেবে।")}</p>
          <button className="pill pill-ink" onClick={() => onOpenBook(b.slug)}>{L("See it in the book", "বইয়ে দেখুন")}</button>
          <p className="label">{L("Sayak will write this by hand, so it will look different. He may shorten it.", "সায়ক এটা নিজের হাতে লিখবেন, তাই দেখতে অন্যরকম হবে। একটু ছোটও করে নিতে পারেন।")}</p>
        </div>

        <div className="folio" style={{ "--cloth": b.cloth } as CSSProperties}>
          <div className="folio-book">
            <div className="folio-page" lang="bn">
              <p className="folio-title">{b.title.bn}</p>
              <p className="folio-author">{SITE.author.bn}</p>
              <div className="folio-lines">
                <label className="sr-only" htmlFor="signed-name" lang={lang}>{L("Who is it for?", "কার জন্য?")}</label>
                <span className="folio-line">
                  <input
                    id="signed-name" maxLength={30} autoComplete="off" lang={lang} placeholder={L("Who is it for?", "কার জন্য?")}
                    value={value.name} onFocus={reveal} onChange={(e) => onChange({ ...value, name: e.target.value })}
                  />
                  {left("name", 30)}
                </span>
                <label className="sr-only" htmlFor="signed-message" lang={lang}>{L("A short message", "ছোট্ট একটা কথা")}</label>
                <span className="folio-line">
                  <textarea
                    id="signed-message" rows={2} maxLength={60} autoComplete="off" lang={lang} placeholder={L("A message, if you like", "একটা কথা, ইচ্ছে হলে")}
                    value={value.message} onFocus={reveal} onChange={(e) => onChange({ ...value, message: e.target.value.replace(/\n/g, " ") })}
                  />
                  {left("message", 60)}
                </span>
              </div>
              <p className="folio-press">{b.publisher.bn}</p>
            </div>
            <div className="folio-cover" aria-hidden>
              <span className="folio-front"><img src={b.cover.front} alt="" draggable={false} /></span>
              <span className="folio-inside"><img src={SCENES[b.slug].src} alt="" loading="lazy" draggable={false} /></span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
