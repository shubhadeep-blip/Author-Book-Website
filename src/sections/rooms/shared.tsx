import { FORMS, canSell, type Book } from "../../site.config";
import { useLang } from "../../i18n";
import { Cover, Price } from "../../components/Paper";

export const TITLE = { en: "Browse by genre", bn: "কোন ধরনের বই চান?" };

/** "4 books" */
export function useCount() {
  const { L, num } = useLang();
  return (n: number) => L(`${n} ${n === 1 ? "book" : "books"}`, `${num(n)}টি বই`);
}

/** A book as a catalogue shows it: the cover and, under it, its name, what it is and what it costs. */
export function Entry({ book, onBook, className = "" }: { book: Book; onBook: (slug: string) => void; className?: string }) {
  const { pick } = useLang();
  return (
    <button className={`entry ${className}`} onClick={() => onBook(book.slug)}>
      <Cover book={book} />
      <span className="entry-words">
        <span className="entry-name">{pick(book.title)}</span>
        <span className="label">{pick(FORMS[book.form])}{canSell(book) && <Price of={book.listPrice!} />}</span>
      </span>
    </button>
  );
}
