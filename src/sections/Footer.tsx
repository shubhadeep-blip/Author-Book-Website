import { Suspense, lazy } from "react";
import type { Light } from "../clock";
import type { SectionId } from "../components/Chrome";
import { useVersion } from "../try";
import { Notes } from "./footers/shared";
import Desk from "./footers/Desk";

export type Lamp = { light: Light; onLight: (l: Light | null) => void };

// kept, and fetched only where one of them is shown
const Postcard = lazy(() => import("./footers/Postcard"));
const LastPage = lazy(() => import("./footers/LastPage"));
const DayLine = lazy(() => import("./footers/DayLine"));
const BigName = lazy(() => import("./footers/BigName"));

/** The last page: him at his desk with his name, a letter when there is news, where else to go, and the small print. `SHOWN` in site.config.ts says which version. */
export default function Footer({ onSection, ...lamp }: Lamp & { onSection: (id: SectionId) => void }) {
  const version = useVersion("footer");
  if (version === 5) return <Suspense fallback={<footer id="footer" data-ground="footer" className="sec min-h-svh" data-block />}><BigName /></Suspense>;
  return (
    <footer id="footer" data-ground={version === 1 ? "desk" : "end"} className="sec foot-page" data-version={version} data-block>
      <Suspense fallback={<div className="min-h-[70svh]" />}>
        {version === 2 ? <Postcard /> : version === 3 ? <LastPage /> : version === 4 ? <DayLine {...lamp} /> : <Desk {...lamp} onSection={onSection} />}
      </Suspense>
      {version !== 1 && <Notes className="foot-notes" />}
    </footer>
  );
}
