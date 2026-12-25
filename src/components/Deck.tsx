import { useEffect } from "react";
import { BOOKS, FEATURED } from "../site.config";
import { SCENES } from "../scenes";
import { DECK } from "../motion";
import type { Mode } from "../stageState";

/** The paintings. One element for the whole site; `tick()` moves every panel. */
export default function Deck({ mode, flat }: {
  mode: Mode;
  flat: boolean; // no WebGL: show printed covers instead of 3D books
}) {
  // decode every painting ahead of time, the featured ones first
  useEffect(() => {
    const imgs = [...DECK.panels].sort((a, b) => FEATURED.indexOf(b[0]) - FEATURED.indexOf(a[0])).map(([, el]) => el.firstElementChild as HTMLImageElement);
    void (async () => { for (const img of imgs) await img.decode().catch(() => {}); })();
  }, []);
  return (
    <div ref={(el) => { DECK.win = el; }} className="deck fade" data-mode={mode}>
      {BOOKS.map((b) => {
        const scene = SCENES[b.slug];
        return (
          <div
            key={b.slug}
            ref={(el) => { if (el) DECK.panels.set(b.slug, el); else DECK.panels.delete(b.slug); }}
            className="scene"
            style={{ visibility: "hidden" }}
          >
            <img src={scene.src} alt="" style={{ objectPosition: scene.focus }} decoding="async" draggable={false} />
            {flat && (mode === "home" || mode === "detail") && (
              <span className="absolute inset-0 flex items-center justify-center">
                <img
                  src={b.cover.front}
                  alt={`${b.title.bn} (${b.title.en})`}
                  className="h-[78%] shadow-[14px_22px_40px_rgba(0,0,0,0.35)]"
                  draggable={false}
                />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
