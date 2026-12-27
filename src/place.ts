/** Where a page was when it was left, for a reload or the way back to it: the browser's own memory is
    off, as each view here says where it starts. Kept as a part of the page and how far into it, since
    the parts further down have only a rough height until they are seen. */
const KEY = "sa-place";

export function keepPlace() {
  const at = [...document.querySelectorAll("section[id], footer[id]")].filter((el) => el.getBoundingClientRect().top <= 1).pop();
  const by = at ? -at.getBoundingClientRect().top : window.scrollY;
  try { sessionStorage.setItem(KEY, JSON.stringify({ hash: location.hash, id: at?.id, by })); } catch { /* storage unavailable */ }
}

/** The height to go back to, or none for a visit that starts afresh. */
export function keptPlace(): number | null {
  const [how] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (!how || how.type === "navigate") return null;
  try {
    const { hash, id, by } = JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
    if (hash !== location.hash || typeof by !== "number") return null;
    const at = id && document.getElementById(id);
    if (!at) return by;
    at.style.contentVisibility = "visible"; // its true height, for as long as it takes to get there
    requestAnimationFrame(() => requestAnimationFrame(() => { at.style.contentVisibility = ""; }));
    return at.getBoundingClientRect().top + window.scrollY + by;
  } catch { return null; }
}
