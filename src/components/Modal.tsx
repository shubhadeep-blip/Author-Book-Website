import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { sound } from "../audio";
import { holdPage } from "../hold";

/** A native dialog: keeps focus inside, closes on Escape or a click outside. */
export default function Modal({
  label, onClose, className = "", style, children,
}: {
  label: string;
  onClose: () => void;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const d = ref.current!, from = document.activeElement;
    if (!d.open) d.showModal();
    d.querySelector<HTMLElement>("[data-first]")?.focus(); // or the browser picks the first button there is
    const letGo = holdPage(d);
    sound.sheet(true);
    return () => {
      letGo();
      sound.sheet(false);
      d.close();
      if (from instanceof HTMLElement && from.isConnected) from.focus({ preventScroll: true }); // the dialog is already gone from the page, so the browser no longer does it
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={`sheet w-[calc(100%-32px)] ${className}`}
      style={style}
      onCancel={(e) => { e.preventDefault(); close.current(); }}
      onClick={(e) => { if (e.target === e.currentTarget) close.current(); }}
    >
      {children}
    </dialog>
  );
}
