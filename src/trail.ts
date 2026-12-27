/** The way a visitor has come: one step for each page opened, as in the browser's own history, and
    how far down each was left. Back leads along it, and a reload finds its place in it. How far is
    kept as a part of the page and how far into that, since the parts further down have only a
    rough height until they are seen. */
const KEY = "sa-trail";
interface Step { hash: string; id?: string; by?: number }

let steps: Step[] = [], at = 0, swapping = false;
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(steps)); } catch { /* storage unavailable */ } };
const mark = () => history.replaceState({ step: at }, "");

try { steps = JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as Step[]; } catch { /* starts afresh */ }
const known = history.state?.step;
if (typeof known === "number" && steps[known]?.hash === location.hash) at = known;
else { steps = [{ hash: location.hash }]; mark(); }

/** Remember how far down this page is. */
export function keepPlace() {
  const part = [...document.querySelectorAll("section[id], footer[id]")].filter((el) => el.getBoundingClientRect().top <= 1).pop();
  Object.assign(steps[at], { id: part?.id, by: part ? -part.getBoundingClientRect().top : window.scrollY });
  save();
}

/** The address has changed: a step on, a step taken instead of the last, or a way back or forward. True if the visitor has been here. */
export function follow(): boolean {
  const step = history.state?.step;
  const been = typeof step === "number" && !!steps[step];
  if (been) at = step;
  else {
    if (!swapping) at++;
    steps = [...steps.slice(0, at), { hash: location.hash }];
    mark();
  }
  swapping = false;
  save();
  return been;
}

/** Another page in place of this one: it does not become a step of its own. */
export function swap(hash: string) {
  if (hash === location.hash) return;
  swapping = true;
  location.replace(hash);
}
/** The same page, under another address. */
export function rename(hash: string) {
  history.replaceState(history.state, "", hash);
  steps[at].hash = hash;
  save();
}

/** Where the visitor came from, if from somewhere on this site. */
export const before = (): Step | undefined => steps[at - 1];

/** How far down this page was when it was left, or null if there is nothing to go by. */
export function keptPlace(): number | null {
  const { id, by } = steps[at];
  if (typeof by !== "number") return null;
  const part = id && document.getElementById(id);
  if (!part) return id ? null : by;
  part.style.contentVisibility = "visible"; // its true height, for as long as it takes to get there
  requestAnimationFrame(() => requestAnimationFrame(() => { part.style.contentVisibility = ""; }));
  return part.getBoundingClientRect().top + window.scrollY + by;
}
/** Whether this visit carries on where the page was left, as after a reload. */
export const resumed = () => (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type !== "navigate";
