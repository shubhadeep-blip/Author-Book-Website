import { Suspense, lazy } from "react";
import type { Light } from "../clock";
import { useVersion } from "../try";
import Contents from "./rooms/Contents";

export interface Genres {
  light: Light;
  onBook: (slug: string) => void;
  onShow: (slug: string) => void; // pick a book out on the shelf
  onGo: (y: number) => void; // glide to a place on the page
}

// kept, and fetched only where one of them is shown
const Pages = lazy(() => import("./rooms/Pages"));
const Catalogue = lazy(() => import("./rooms/Catalogue"));
const Drum = lazy(() => import("./rooms/Drum"));

/** The six kinds of book he writes (`ROOMS`), and the books of each. `SHOWN` in site.config.ts says which version. */
export default function Rooms(props: Genres) {
  const version = useVersion("rooms");
  if (version === 1) return <Contents {...props} />;
  return (
    <Suspense fallback={<section id="rooms" data-ground="room:horror" className="sec min-h-svh" data-block />}>
      {version === 2 ? <Pages {...props} /> : version === 3 ? <Catalogue {...props} /> : <Drum {...props} />}
    </Suspense>
  );
}
