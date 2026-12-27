import { ROOMS, inRoom } from "../../site.config";
import { useLang } from "../../i18n";
import { Lines } from "../../components/Reveal";
import type { Genres } from "../Rooms";
import { Entry, TITLE } from "./shared";

/** 3: a publisher's catalogue. Every genre and every book in one quiet list, on one grid: nothing to press, nothing that moves. */
export default function Catalogue({ onBook }: Genres) {
  const { pick } = useLang();
  return (
    <section id="rooms" className="sec catalogue" data-block>
      <Lines className="side-title" lines={[pick(TITLE)]} />
      {ROOMS.map((r) => (
        <article key={r.id} data-ground={`room:${r.id}`} className="catalogue-band">
          <div className="catalogue-words">
            <h3 className="title-1">{pick(r.name)}</h3>
            <p className="lead">{pick(r.about)}</p>
          </div>
          <div className="catalogue-books">{inRoom(r.id).map((b) => <Entry key={b.slug} book={b} onBook={onBook} />)}</div>
        </article>
      ))}
    </section>
  );
}
