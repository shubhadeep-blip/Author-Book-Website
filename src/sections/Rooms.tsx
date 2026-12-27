import { useRef, useState, type CSSProperties } from "react";
import { ROOMS, inRoom } from "../site.config";
import { clamp01 } from "../stageState";
import { put, smoother, turned } from "../motion";
import { useLang } from "../i18n";
import { Cover, lightAt } from "../components/Paper";
import { PINNED_SCENE, useLean, useScrub, useStill } from "../components/Reveal";

const LAST_ROOM = ROOMS.length - 1;
const STEP = 0.8; // screens of scroll to a room
const DIM = 0.66; // how much of its colour the name before or after has: any less and it cannot be read by day

/** Where a room's books pass its name, by how many there are: across (% of the window), away from
    the middle (% of its height), how large, and how much faster than the name they travel. Each
    side weighs as much as the other, and none of them touches a name. */
interface Slot { x: number; y: number; size: number; pace: number }
const WIDE: Record<number, Slot[]> = {
  1: [{ x: 14, y: 0, size: 1.3, pace: 1.2 }], // what is said of the room stands across from it
  3: [{ x: 13, y: 0, size: 1.15, pace: 1.1 }, { x: 87, y: -21, size: 0.78, pace: 0.9 }, { x: 81, y: 22, size: 0.78, pace: 1.5 }],
  4: [{ x: 13, y: -8, size: 1, pace: 1.1 }, { x: 87, y: 8, size: 1, pace: 1.4 }, { x: 24, y: 31, size: 0.66, pace: 1.75 }, { x: 76, y: -31, size: 0.66, pace: 0.85 }],
};
const TALL: Record<number, Slot[]> = {
  1: [{ x: 50, y: -25.5, size: 1.2, pace: 1 }],
  3: [{ x: 27, y: -25, size: 1.08, pace: 1.1 }, { x: 73, y: -25, size: 1.08, pace: 1.3 }, { x: 50, y: 22.5, size: 1.08, pace: 1.6 }],
  4: [{ x: 27, y: -25, size: 1.08, pace: 1.1 }, { x: 73, y: 22.5, size: 1.08, pace: 1.4 }, { x: 73, y: -25, size: 0.92, pace: 1.7 }, { x: 27, y: 22.5, size: 0.92, pace: 0.9 }],
};
const slotOf = (wide: boolean, n: number, j: number): Slot => {
  const all = (wide ? WIDE : TALL)[inRoom(ROOMS[n].id).length] ?? (wide ? WIDE : TALL)[4], slot = all[j % all.length];
  return wide && all.length === 3 && n % 2 === 0 ? { ...slot, x: 100 - slot.x } : slot; // from one room to the next they change sides
};
const SMALL = 0.72; // the name before or after, beside the one in the middle

/**
 * The six kinds of book he writes (`ROOMS`). Their names pass the middle of the window one after
 * another, each growing as it arrives; the room's covers rise past it, all at speeds of their
 * own, and the page takes the room's colour.
 */
export default function Rooms({ onShow, onBook, onGo }: { onShow: (slug: string) => void; onBook: (slug: string) => void; onGo: (y: number) => void }) {
  const { lang, L, pick, num } = useLang();
  const still = useStill();
  const wrap = useRef<HTMLElement>(null);
  const drum = useRef<HTMLDivElement>(null);
  const names = useRef<(HTMLLIElement | null)[]>([]);
  const covers = useRef<(HTMLButtonElement | null)[][]>(ROOMS.map(() => []));
  const [at, setAt] = useState(0);

  useLean(drum);
  useScrub(wrap, PINNED_SCENE, (p) => {
    if (still) return;
    const t = p * LAST_ROOM, i = Math.min(LAST_ROOM, Math.floor(t)), x = i + turned(t - i);
    const h = window.innerHeight, wide = window.innerWidth / h > 0.95;
    names.current.forEach((el, n) => {
      if (!el) return;
      const d = n - x, far = Math.abs(d);
      put(el, "visibility", far > 1.8 ? "hidden" : "visible");
      if (far > 1.8) return;
      const away = Math.sign(d) * (Math.min(1, far) * 1.02 + Math.max(0, far - 1) * 0.8);
      put(el, "transform", `translate(-50%, calc(-50% + ${away.toFixed(4)}em)) scale(${(1 - (1 - SMALL) * Math.min(1, far)).toFixed(4)})`);
      put(el, "opacity", (far < 1 ? 1 - (1 - DIM) * smoother(0, 1, far) : DIM * clamp01((1.8 - far) / 0.8)).toFixed(3));
    });
    covers.current.forEach((room, n) => room.forEach((el, j) => {
      if (!el) return;
      // in a tall window there is no room beside the names: the books come in from the sides, over and under them
      const slot = slotOf(wide, n, j), d = (n - x) * 0.55 + (n - t) * 0.45, y = slot.y / 100 + d * slot.pace * (wide ? 1 : 0.1);
      const aside = wide ? 0 : (slot.x < 50 ? -88 : 88) * Math.abs(d) ** 1.2;
      const out = Math.abs(y) > 0.95 || Math.abs(aside) > 48;
      put(el, "visibility", out ? "hidden" : "visible");
      if (out) return;
      put(el, "left", `${(slot.x + aside).toFixed(2)}%`);
      put(el, "--size", String(slot.size));
      put(el, "transform", `translate(-50%, -50%) translate3d(0, ${(y * h).toFixed(1)}px, 0)`);
      lightAt(el, 0.5 - y * 0.62);
    }));
    setAt(Math.round(x));
  });

  const go = (n: number) => {
    const el = wrap.current!;
    onGo(el.getBoundingClientRect().top + window.scrollY + ((el.offsetHeight - window.innerHeight) * n) / LAST_ROOM);
  };
  const count = (n: number) => L(`${n} ${n === 1 ? "book" : "books"}`, `${num(n)}টি বই`);

  if (still) return (
    <section ref={wrap} id="rooms" data-ground="room:horror" className="sec" data-block>
      <h2 className="side-title mb-16">{L("Browse by genre", "কোন ধরনের বই চান?")}</h2>
      <ul className="grid gap-24">
        {ROOMS.map((r) => (
          <li key={r.id}>
            <h3 className="title-1">{pick(r.name)}</h3>
            <p className="label mt-2">{pick(r.about)}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-6">
              {inRoom(r.id).map((b) => <button key={b.slug} className="link" onClick={() => onBook(b.slug)} aria-label={pick(b.title)}><Cover book={b} className="aspect-[0.68] w-[132px]" /></button>)}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );

  const room = ROOMS[at], lone = inRoom(room.id).length === 1;
  return (
    <section ref={wrap} id="rooms" data-ground={`room:${room.id}`} className="relative z-30" style={{ height: `${(LAST_ROOM * STEP + 1) * 100}svh` }} data-block>
      <div ref={drum} className="stage rooms">
        <h2 className="title-2 rooms-head">{L("Browse by genre", "কোন ধরনের বই চান?")}</h2>
        <ol className="rooms-names">
          {ROOMS.map((r, n) => (
            <li key={r.id} ref={(el) => { names.current[n] = el; }}>
              <button
                lang={lang}
                onClick={() => (n === at ? onShow(inRoom(r.id)[0].slug) : go(n))}
                onFocus={(e) => { if (n !== at && e.currentTarget.matches(":focus-visible")) go(n); }}
                aria-label={`${pick(r.name)}, ${count(inRoom(r.id).length)}`}
              >
                {pick(r.name)}
              </button>
            </li>
          ))}
        </ol>
        {ROOMS.map((r, n) => inRoom(r.id).map((b, j) => (
          <button
            key={b.slug} ref={(el) => { covers.current[n][j] = el; }} className="rooms-cover" style={{ "--way": j % 2 ? -1 : 1 } as CSSProperties}
            tabIndex={n === at ? 0 : -1} onClick={() => onBook(b.slug)} aria-label={pick(b.title)}
          >
            <Cover book={b} />
          </button>
        )))}
        <div key={String(lone)} className={`rooms-foot ${lone ? "swap" : ""}`} data-lone={lone || undefined}>
          <p key={room.id} className="lead swap">{pick(room.about)}</p>
          <button className="act" onClick={() => onShow(inRoom(room.id)[0].slug)}>
            {L(inRoom(room.id).length === 1 ? "See it on the shelf" : `See ${count(inRoom(room.id).length)} on the shelf`, `তাকে দেখুন: ${count(inRoom(room.id).length)}`)}
          </button>
        </div>
      </div>
    </section>
  );
}
