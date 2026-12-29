import { useRef, type CSSProperties } from "react";
import { SET, bookBySlug, priceFor } from "../site.config";
import { smoother } from "../motion";
import { useLang } from "../i18n";
import { Cover, Price } from "../components/Paper";
import { Lines, usePart, usePast, useScrub, useStill } from "../components/Reveal";
import { sound } from "../audio";

const BOOKS = SET.slugs.map(bookBySlug);
const LIST = BOOKS.reduce((a, b) => a + priceFor(b, "print"), 0), OFF = Math.round(LIST * SET.off);

/** Three horror books for less than they cost one by one. They lie on one pile, and are dealt out
    as the page is scrolled up to them. */
export default function Set({ done, onBook, onAdd, onCart }: {
  done: boolean; // all three are in the cart
  onBook: (slug: string) => void;
  onAdd: () => void;
  onCart: () => void;
}) {
  const { lang, L, pick, num, money } = useLang();
  const still = useStill();
  const wrap = useRef<HTMLElement>(null), spread = useRef<HTMLDivElement>(null), fan = useRef<HTMLDivElement>(null);
  usePart(wrap, spread);
  const spreads = usePast(0.3, (out) => { if (out) sound.fan(); });
  useScrub(wrap, ["start 0.8", "start 0"], (p) => { const dealt = still ? 1 : smoother(0, 1, p); fan.current?.style.setProperty("--dealt", dealt.toFixed(4)); spreads(dealt); });
  const percent = Math.round(SET.off * 100);
  return (
    <section ref={wrap} id="set" data-ground="set" className="sec one" data-block>
      <div ref={spread} className="around">
        <div className="set-says">
          <Lines className="side-title" lines={lang === "bn" ? ["ভয়ের", "তিনটি বই"] : ["Three", "horror books"]} />
          <p className="lead">{L(`Buy them together and save ${percent}%. They come in one box.`, `একসঙ্গে নিলে ${num(percent)}% ছাড়। তিনটে একটাই বাক্সে আসবে।`)}</p>
        </div>
        <div ref={fan} className="set-fan">
          {BOOKS.map((b, i) => (
            <button key={b.slug} style={{ "--n": i - 1 } as CSSProperties} onClick={() => onBook(b.slug)} aria-label={pick(b.title)}><Cover book={b} /></button>
          ))}
        </div>
        <div className="set-buy">
          <ul>
            {BOOKS.map((b) => (
              <li key={b.slug}><button className="set-row" onClick={() => onBook(b.slug)}><span>{pick(b.title)}</span><Price of={priceFor(b, "print")} size="s" /></button></li>
            ))}
          </ul>
          <p className="set-total"><span><Price of={LIST - OFF} was={LIST} size="l" /></span><span className="save">{L(`You save ${money(OFF)}`, `${money(OFF)} বাঁচবে`)}</span></p>
          <div className="set-act" role="status">
            {done
              ? <><button className="pill pill-ink" onClick={onCart}>{L("Go to cart", "কার্টে যান")}</button><span className="label">{L("All three are in your cart.", "তিনটেই আপনার কার্টে আছে।")}</span></>
              : <button className="pill pill-ink" onClick={onAdd}>{L("Add all three to cart", "তিনটেই কার্টে রাখুন")}</button>}
          </div>
        </div>
      </div>
    </section>
  );
}
