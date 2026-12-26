import { useRef } from "react";
import { FORMS, roomById, type Book } from "../site.config";
import { digits, useLang } from "../i18n";
import { put } from "../motion";
import { useScrub } from "./Reveal";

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

/** A small printed cover, with its joint and a band of light that `lightAt` moves across it. */
export function Cover({ book, className = "" }: { book: Book; className?: string }) {
  return <span className={`cover ${className}`}><img src={book.cover.front} alt="" loading="lazy" decoding="async" draggable={false} /><span className="shine" /></span>;
}
/** Where the light stands on the covers in `el`: 0 before the first edge, 1 past the last. */
export function lightAt(el: HTMLElement | null | undefined, p: number) {
  el?.querySelectorAll<HTMLElement>(".shine").forEach((s) => put(s, "transform", `translate3d(${(p * 320 - 160).toFixed(1)}%, 0, 0)`));
}
/** The same cover, with the light passing over it as the page is scrolled. */
export function LitCover({ book }: { book: Book }) {
  const ref = useRef<HTMLSpanElement>(null);
  useScrub(ref, ["start end", "end start"], (p) => lightAt(ref.current, p));
  return <span ref={ref} className="block"><Cover book={book} /></span>;
}
