import type { Light } from "../clock";
import { useVersion } from "../try";
import { Notes } from "./footers/shared";
import Desk from "./footers/Desk";
import Postcard from "./footers/Postcard";
import LastPage from "./footers/LastPage";
import DayLine from "./footers/DayLine";

export type Lamp = { light: Light; onLight: (l: Light | null) => void };

/** The last page: a letter when there is news, and the small print. His name heads every page, so it is not repeated large. */
export default function Footer(lamp: Lamp) {
  const version = useVersion("footer");
  return (
    <footer id="footer" data-ground="end" className="sec foot-page" data-version={version} data-block>
      {version === 2 ? <Postcard /> : version === 3 ? <LastPage /> : version === 4 ? <DayLine {...lamp} /> : <Desk {...lamp} />}
      <Notes />
    </footer>
  );
}
