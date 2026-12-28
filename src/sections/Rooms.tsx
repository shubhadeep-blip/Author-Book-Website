import { Suspense, lazy } from "react";
import type { Light } from "../clock";
import { useVersion } from "../try";
import Pages from "./rooms/Pages";

export interface Genres {
  light: Light;
  onBook: (slug: string) => void;
  onShow: (slug: string) => void; // pick a book out on the shelf
  onGo: (y: number) => void; // glide to a place on the page
}

// kept, and fetched only where one of them is shown
const Contents = lazy(() => import("./rooms/Contents"));
const Catalogue = lazy(() => import("./rooms/Catalogue"));
const Drum = lazy(() => import("./rooms/Drum"));

/** The six kinds of book he writes (`ROOMS`), and the books of each. `SHOWN` in site.config.ts says which version. */
export default function Rooms(props: Genres) {
  const version = useVersion("rooms");
  if (version === 2) return <Pages {...props} />; // the one that is shown is there from the first moment: its height decides where everything below it is
  return (
    <Suspense fallback={<section id="rooms" data-ground="room:horror" className="sec min-h-svh" data-block />}>
      {version === 1 ? <Contents {...props} /> : version === 3 ? <Catalogue {...props} /> : <Drum {...props} />}
    </Suspense>
  );
}
