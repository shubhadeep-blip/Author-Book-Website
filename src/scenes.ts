// ─── Paintings behind the books ─────────────────────────────────────────────
// Public-domain works of the Bengal School, from Wikimedia Commons. To change
// one, replace its file in src/assets/scenes and run `python3 scripts/ink.py`.
// The deck shows the baked grey in `ink/`, laid over each book's colour; the
// paintings in their own colours are the originals beside it.
import staircase from "./assets/scenes/ink/staircase.webp";
import flame from "./assets/scenes/ink/shaded-flame.webp";
import mist from "./assets/scenes/ink/trees-in-mist.webp";
import star from "./assets/scenes/ink/evening-star.webp";
import city from "./assets/scenes/ink/city-in-the-night.webp";
import dwarkapuri from "./assets/scenes/ink/dwarkapuri.webp";
import champa from "./assets/scenes/ink/sat-bhai-champa.webp";
import hills from "./assets/scenes/ink/hillscape.webp";
import domes from "./assets/scenes/ink/jibansmriti-river.webp";
import boat from "./assets/scenes/ink/village-music.webp";
import river from "./assets/scenes/ink/river-view.webp";

export interface Scene {
  src: string;
  focus: string; // CSS object-position: the part that stays in view when cropped
  credit: string;
}

const G = "Gaganendranath Tagore", A = "Abanindranath Tagore";
const P = {
  staircase: { src: staircase, focus: "50% 24%", credit: `${G}, Meeting at the Staircase` },
  flame: { src: flame, focus: "50% 14%", credit: `${G}, Shaded Flame` },
  mist: { src: mist, focus: "50% 38%", credit: `${A}, untitled landscape` },
  star: { src: star, focus: "50% 34%", credit: `${G}, Landscape with Evening Star, Ranchi` },
  city: { src: city, focus: "50% 38%", credit: `${G}, City in the Night` },
  dwarkapuri: { src: dwarkapuri, focus: "50% 40%", credit: `${G}, Dwarkapuri` },
  champa: { src: champa, focus: "50% 80%", credit: `${G}, Sat-Bhai Champa` },
  hills: { src: hills, focus: "50% 46%", credit: `${A}, Hillscape` },
  domes: { src: domes, focus: "50% 68%", credit: `${G}, illustration for Jibansmriti (recoloured for night)` },
  boat: { src: boat, focus: "50% 58%", credit: `${A}, Village Music` },
  river: { src: river, focus: "50% 84%", credit: `${G}, River View` },
} satisfies Record<string, Scene>;

export const SCENES: Record<string, Scene> = {
  "noyti-raktakto-rabibar": P.staircase,
  "kuashar-phool": P.mist,
  "midnight-horror": P.flame,
  "hawar-raat": P.star,
  "tar-chokher-taray": P.staircase,
  "jonakir-rong": P.mist,
  "ghumatechhe": P.city,
  "arin": P.dwarkapuri,
  "kaktarua": P.city,
  "ghumghat": P.hills,
  "bhasanbari": P.domes,
  "bhalobesechhilo-jara": P.star,
  "taldighite-bhasiye-debo": P.boat,
  "andhare-joler-kolahol": P.domes,
  "mrito-pechader-gaan": P.champa,
  "sera-45": P.dwarkapuri,
  "sayaknama": P.river,
};

export const CREDITS = Object.values(P).map((s) => s.credit);
