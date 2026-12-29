import { useRef, type CSSProperties } from "react";
import { SITE, bookBySlug, priceFor } from "../site.config";
import { SCENES } from "../scenes";
import { smoother } from "../motion";
import { winPx } from "../stageState";
import { useLang } from "../i18n";
import type { Dedication } from "../components/DedicationForm";
import { Way, lightAt } from "../components/Paper";
import { Lines, PINNED_SCENE, usePast, useScrub, useStill } from "../components/Reveal";
import { sound } from "../audio";

/**
 * A signed copy. The book stands closed and straight in the middle of the page and opens as it is scrolled,
 * and the words to either side move apart to make room for it. On its title page are two empty
 * lines, and what the reader types there is what he will write.
 */
export default function Signed({ value, onChange, qty, onAdd, onLess, onOpenBook, onGo }: {
  value: Dedication;
  onChange: (d: Dedication) => void;
  qty: number; // signed copies of it in the cart
  onAdd: (slug: string) => void;
  onLess: (slug: string) => void;
  onOpenBook: (slug: string) => void;
  onGo: (y: number) => void;
}) {
  const { lang, L, num, money } = useLang();
  const still = useStill();
  const wrap = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null);
  const b = bookBySlug("kuashar-phool");
  const opens = usePast(0.42, sound.board);
  useScrub(wrap, PINNED_SCENE, (p) => {
    const el = stage.current!, open = still ? 1 : smoother(0.04, 0.72, p);
    el.style.setProperty("--open", open.toFixed(4));
    el.style.setProperty("--ruled", (still ? 1 : smoother(0.62, 0.9, p)).toFixed(4));
    el.toggleAttribute("data-open", open > 0.6);
    opens(open);
    lightAt(el, 0.34 + open * 0.7);
  });
  /** Every letter is heard as it is written, and none as it is taken back. */
  const write = (key: keyof Dedication, words: string) => { if (words.length > value[key].length) sound.pen(); onChange({ ...value, [key]: words }); };
  /** Reached with the keyboard before the book is open: open it. */
  const reveal = () => {
    const el = wrap.current!;
    if (!stage.current!.hasAttribute("data-open")) onGo(el.getBoundingClientRect().top + window.scrollY + (el.offsetHeight - winPx()) * 0.9);
  };
  const left = (key: keyof Dedication, max: number) => <span className="folio-left" aria-hidden>{num(max - value[key].length)}</span>;
  return (
    <section ref={wrap} id="signed" data-ground="signed" data-rest={still ? undefined : 0.9} className="relative z-30" style={{ height: still ? undefined : "230svh" }} data-block>
      <div ref={stage} className="stage signed">
        <Lines className="side-title signed-title" lines={lang === "bn" ? ["সায়কের", "হাতের সই"] : ["Signed", "by Sayak"]} />
        <div className="signed-words">
          <p className="lead">{L(
            `Type a name on the page. Sayak writes it in your book by hand and signs it. ${money(SITE.signedExtra)} more than a plain copy, sent within seven days.`,
            `পাতায় একটা নাম লিখুন। সায়ক সেটা নিজের হাতে আপনার বইয়ে লিখে সই করবেন। সাধারণ কপির চেয়ে ${money(SITE.signedExtra)} বেশি, সাত দিনের মধ্যে পাঠানো হবে।`
          )}</p>
          <div className="signed-act">
            <Way
              solid qty={qty} price={priceFor(b, "signed")} label={L("Add to cart", "কার্টে রাখুন")} held={(n) => L(`${n} signed`, `সই করা ${num(n)}টি`)}
              onAdd={() => onAdd(b.slug)} onLess={() => onLess(b.slug)}
            />
            <button className="act" onClick={() => onOpenBook(b.slug)}>{L("See it in the book", "বইয়ে দেখুন")}</button>
          </div>
          <p className="label">{L("His own handwriting will look different, and he may shorten a long message.", "ওঁর নিজের হাতের লেখা দেখতে অন্যরকম হবে, লম্বা কথা একটু ছোটও করে নিতে পারেন।")}</p>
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
                    value={value.name} onFocus={reveal} onChange={(e) => write("name", e.target.value)}
                  />
                  {left("name", 30)}
                </span>
                <label className="sr-only" htmlFor="signed-message" lang={lang}>{L("A short message", "ছোট্ট একটা কথা")}</label>
                <span className="folio-line">
                  <textarea
                    id="signed-message" rows={2} maxLength={60} autoComplete="off" lang={lang} placeholder={L("A message, if you like", "একটা কথা, ইচ্ছে হলে")}
                    value={value.message} onFocus={reveal} onChange={(e) => write("message", e.target.value.replace(/\n/g, " "))}
                  />
                  {left("message", 60)}
                </span>
              </div>
              <p className="folio-press">{b.publisher.bn}</p>
            </div>
            <div className="folio-cover" aria-hidden>
              <span className="folio-front"><img src={b.cover.front} alt="" draggable={false} /><span className="shine" /></span>
              <span className="folio-inside"><img src={SCENES[b.slug].src} alt="" loading="lazy" draggable={false} /></span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
