/**
 * Holds the page still under a dialog or the menu, and leaves its scrollbar where it is: hiding
 * that would move everything sideways, or leave a bare strip beside the shade. What lies in
 * `over` can still scroll by itself. Returns how to let go.
 */
export function holdPage(over: HTMLElement) {
  /** Whether something under the pointer still has room to scroll that way. */
  const moves = (from: EventTarget | null, by: number) => {
    for (let el = from as HTMLElement | null; el && over.contains(el); el = el.parentElement) {
      const room = el.scrollHeight - el.clientHeight;
      if (room > 1 && /auto|scroll/.test(getComputedStyle(el).overflowY) && (by < 0 ? el.scrollTop > 0 : el.scrollTop < room - 1)) return true;
    }
    return false;
  };
  let at = 0;
  const wheel = (e: WheelEvent) => { if (!e.ctrlKey && !moves(e.target, e.deltaY)) e.preventDefault(); };
  const touch = (e: TouchEvent) => { at = e.touches[0].clientY; };
  const drag = (e: TouchEvent) => { if (e.touches.length === 1 && !moves(e.target, at - e.touches[0].clientY)) e.preventDefault(); };
  const keys: Record<string, number> = { PageDown: 1, PageUp: -1, End: 1, Home: -1, ArrowDown: 1, ArrowUp: -1, " ": 1 };
  const key = (e: KeyboardEvent) => {
    const el = e.target as Element;
    if (!(e.key in keys) || el.closest("input, textarea, select, [role=slider]") || (e.key === " " && el.closest("button, a, summary"))) return;
    if (!moves(e.target, keys[e.key])) e.preventDefault();
  };
  const open = { passive: false, capture: true };
  window.addEventListener("wheel", wheel, open);
  window.addEventListener("touchstart", touch, { passive: true, capture: true });
  window.addEventListener("touchmove", drag, open);
  window.addEventListener("keydown", key, true);
  return () => {
    window.removeEventListener("wheel", wheel, true);
    window.removeEventListener("touchstart", touch, true);
    window.removeEventListener("touchmove", drag, true);
    window.removeEventListener("keydown", key, true);
  };
}
