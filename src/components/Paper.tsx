import { useEffect, useRef } from "react";
import { FORMS, roomById, type Book } from "../site.config";
import { digits, useLang } from "../i18n";
import { put } from "../motion";
import { useScrub } from "./Reveal";

/** What something costs, in bold. `s`: a sum on the way to a total, which stays plain. `was`: what it cost before money came off; it is struck through. */
export function Price({ of, was, size = "m", minus = false }: { of: number; was?: number; size?: "s" | "m" | "l"; minus?: boolean }) {
  const { lang, L } = useLang();
  const rupees = (n: number) => `₹${digits(Math.round(n).toLocaleString("en-IN"), lang)}`;
  return (
    <>
      {was !== undefined && <><span className="sr-only">{L("Before: ", "আগে: ")}</span><s className="price-was">{rupees(was)}</s><span className="sr-only">{L(" Now: ", " এখন: ")}</span></>}
      <span className="price" data-size={size}>{minus && "−"}{rupees(of)}</span>
    </>
  );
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

/** One way to buy a book. Once it is in the cart, the same button counts the copies. */
export function Way({ solid = false, label, held, price, qty, onAdd, onLess }: {
  solid?: boolean;
  label: string;
  held: (n: number) => string;
  price: number;
  qty: number;
  onAdd: () => void;
  onLess: () => void;
}) {
  const { L } = useLang();
  const next = useRef<HTMLButtonElement>(null), pressed = useRef(false);
  // whoever pressed it keeps their place when one button gives way to another
  useEffect(() => { if (pressed.current) next.current?.focus({ preventScroll: true }); pressed.current = false; }, [qty > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const press = (fn: () => void) => () => { pressed.current = true; fn(); };
  return qty ? (
    <div className={`pill stepper ${solid ? "pill-ink" : ""}`}>
      <button onClick={press(onLess)} aria-label={L(`Remove one: ${label}`, `একটা কমান: ${label}`)}>−</button>
      <span aria-live="polite">{held(qty)}</span>
      <button ref={next} onClick={onAdd} aria-label={L(`Add one more: ${label}`, `আরও একটা: ${label}`)}>+</button>
    </div>
  ) : (
    <button ref={next} className={`pill ${solid ? "pill-ink" : "pill-quiet"}`} onClick={press(onAdd)}>{label} <Price of={price} /></button>
  );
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
