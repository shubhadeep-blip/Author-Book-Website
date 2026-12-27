import type { CSSProperties } from "react";
import { CLOSES, OPENS, isOnAir, msToFive, msToTen, useClock } from "../clock";
import { useLang } from "../i18n";
import { Roll } from "../components/Reveal";

/** When the free story can be read, drawn as a line: from now to ten, and the hours it is open. */
export default function Hours() {
  const { L, num } = useLang();
  const air = useClock(isOnAir);
  const s = useClock(() => Math.ceil((isOnAir() ? msToFive() : msToTen()) / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  const en = s <= 60 ? `${s} ${s === 1 ? "second" : "seconds"}` : [h && `${h} h`, m && `${m} min`].filter(Boolean).join(" ");
  const bn = s <= 60 ? `${s} সেকেন্ড` : [h && `${h} ঘণ্টা`, m && `${m} মিনিট`].filter(Boolean).join(" ");
  const night = ((CLOSES - OPENS + 24) % 24) * 3600; // how long it is open
  return (
    <div className="hours" data-air={air || undefined} style={{ "--at": air ? (1 - s / night).toFixed(4) : 0 } as CSSProperties}>
      <p className="title-2 hours-left"><Roll text={air ? L(`${en} left`, `আর ${bn} খোলা`) : L(`Opens in ${en}`, `আর ${bn} পরে খুলবে`)} /></p>
      <div className="hours-line" aria-hidden><i /></div>
      <ul className="hours-stops label">
        {!air && <li>{L("Now", "এখন")}</li>}
        <li>{air ? L("Opened 10 PM", `খুলেছে রাত ${num(10)}টায়`) : L("Opens 10 PM", `খোলে রাত ${num(10)}টায়`)}</li>
        <li>{L("Closes 5 AM", `বন্ধ ভোর ${num(5)}টায়`)}</li>
      </ul>
    </div>
  );
}
