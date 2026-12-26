import { FORMS, roomById, type Book } from "../site.config";
import { digits, useLang } from "../i18n";

export function Price({ of, size = "m", minus = false }: { of: number; size?: "s" | "m" | "l"; minus?: boolean }) {
  const { lang } = useLang();
  return <span className="price" data-size={size}>{minus && "−"}₹{digits(Math.round(of).toLocaleString("en-IN"), lang)}</span>;
}

/** What a book is: "Horror, novel, 2025". A room that already names the form doesn't say it twice. */
export function Kind({ of }: { of: Book }) {
  const { pick, num } = useLang();
  const room = pick(roomById(of.room).name), form = pick(FORMS[of.form]).toLowerCase();
  return <>{room}, {!room.toLowerCase().includes(form) && `${form}, `}{num(of.year)}</>;
}

/** The main way in: what it does, and what the book costs. */
export function Buy({ price, label, onClick }: { price?: number; label: string; onClick: () => void }) {
  return <button className="pill pill-ink" onClick={onClick}>{label}{price !== undefined && <Price of={price} />}</button>;
}

/** A small printed cover, with its joint and a little sheen. */
export function Cover({ book, className = "" }: { book: Book; className?: string }) {
  return <span className={`cover ${className}`}><img src={book.cover.front} alt="" loading="lazy" draggable={false} /></span>;
}
