import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { useInView } from "motion/react";
import { ROOMS, inRoom } from "../../site.config";
import { useLang } from "../../i18n";
import type { Genres } from "../Rooms";
import { Entry, TITLE, useCount } from "./shared";

const REST = 110; // how long the pointer rests on a name before it is chosen, in ms

/**
 * 1: the contents page of a magazine. All six genres stand in one list, and the books of the one
 * that is chosen lie beside it, the first of them large. The page takes the genre's colours.
 */
export default function Contents({ onBook }: Genres) {
  const { pick } = useLang();
  const count = useCount();
  const [at, setAt] = useState(0);
  const root = useRef<HTMLElement>(null), tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const seen = useInView(root, { once: true, amount: 0.3 });

  // On its way across to the books the pointer passes over other names. Only one it rests on, or moves down to, is chosen.
  const wait = useRef({ n: -1, id: 0 });
  const rest = () => { window.clearTimeout(wait.current.id); wait.current = { n: -1, id: 0 }; };
  useEffect(() => rest, []);
  const over = (e: PointerEvent, n: number) => {
    if (e.pointerType !== "mouse" || n === at) return rest();
    const across = Math.abs(e.movementX) > Math.abs(e.movementY);
    if (wait.current.n === n && !across) return;
    rest();
    wait.current = { n, id: window.setTimeout(() => setAt(n), REST) };
  };
  const key = (e: KeyboardEvent) => {
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: ROOMS.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const n = (to + ROOMS.length) % ROOMS.length;
    setAt(n);
    tabs.current[n]?.focus({ preventScroll: true });
  };

  return (
    <section ref={root} id="rooms" data-ground={`room:${ROOMS[at].id}`} className="sec one toc" data-seen={seen || undefined} data-block>
      <div className="toc-page">
        <h2 className="title-2 toc-head">{pick(TITLE)}</h2>
        <div className="toc-list" role="tablist" aria-orientation="vertical" aria-label={pick(TITLE)} onKeyDown={key} onPointerLeave={rest}>
          {ROOMS.map((r, n) => (
            <button
              key={r.id} ref={(el) => { tabs.current[n] = el; }} id={`genre-${r.id}`} role="tab" className="toc-row" style={{ "--i": n } as CSSProperties}
              aria-selected={n === at} aria-controls={`books-${r.id}`} tabIndex={n === at ? 0 : -1}
              onClick={() => { rest(); setAt(n); }} onPointerMove={(e) => over(e, n)}
            >
              <span className="toc-name">{pick(r.name)}</span>
              <span className="toc-count label">{count(inRoom(r.id).length)}</span>
            </button>
          ))}
        </div>
        <div className="toc-books">
          {ROOMS.map((r, n) => {
            const books = inRoom(r.id), [first, ...rest] = books;
            return (
              <div key={r.id} id={`books-${r.id}`} role="tabpanel" aria-labelledby={`genre-${r.id}`} className="toc-set" data-on={n === at || undefined} data-lone={!rest.length || undefined} inert={n !== at} style={{ "--n": books.length, "--rest": Math.max(2, rest.length) } as CSSProperties}>
                <Entry book={first} onBook={onBook} className="entry-first" />
                <div className="toc-side">
                  <p className="turns-hook">{pick(r.about)}</p>
                  {rest.length ? <div className="toc-rest">{rest.map((b) => <Entry key={b.slug} book={b} onBook={onBook} />)}</div>
                    : <p className="lead toc-alone">{pick(first.hook)}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
