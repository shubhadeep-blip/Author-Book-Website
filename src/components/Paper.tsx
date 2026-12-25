import type { Book } from "../site.config";
import { digits, useLang } from "../i18n";
import { Arrow } from "./Icons";

/** A price, set the way it is printed on the back of a book: big figures and a small raised ₹. */
export function Price({ of, size = "m", minus = false }: { of: number; size?: "s" | "m" | "l"; minus?: boolean }) {
  const { lang } = useLang();
  return (
    <span className="price" data-size={size}>
      {minus && "−"}<span className="price-sign">₹</span>{digits(Math.round(of).toLocaleString("en-IN"), lang)}
    </span>
  );
}

/** The main way in: a counterfoil. The price is the stub, and it starts to tear when you reach for it. */
export function Ticket({ price, label, onClick, className = "" }: { price?: number; label: string; onClick: () => void; className?: string }) {
  return (
    <button className={`ticket ${className}`} data-stub={price !== undefined || undefined} onClick={onClick}>
      {price !== undefined && <span className="ticket-stub"><Price of={price} /></span>}
      <span className="ticket-go">{label}<Arrow dir="right" /></span>
    </button>
  );
}

/** A small printed cover, with its joint and a little sheen. */
export function Cover({ book, className = "" }: { book: Book; className?: string }) {
  return <span className={`cover ${className}`}><img src={book.cover.front} alt="" loading="lazy" draggable={false} /></span>;
}
