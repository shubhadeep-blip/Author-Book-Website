# Stripe Press: what I measured

Source for the design system file later. Inspected live on 25 December 2026 at 1440x900 and 375x812. Values are from computed styles or their shipped code unless marked "by eye".

## Stack

Next.js, styled-components, Three.js through react-three-fiber, Howler for sound. One fixed full-window canvas for every view. Camera: field of view 18, position z=54, percentage-closer soft shadows. Books share one `book.glb` model with per-book texture maps (diffuse, bump, foil). There are also models for merchandise.

## Page map

| View | URL | What it does |
|---|---|---|
| Home | `/` | Hero of 4 featured books, shelf of 21, multimedia, footer. About 6,700px tall |
| Detail | `/book/:slug` | Split view. All books in one scroll of about 77,600px, with the URL changing as you pass each |
| Reader | `/book/:slug/page/:n` | Sample pages in 3D, with a link per spread |
| Cart | `/cart` | Books lie in a stack on a landscape |
| Menu | overlay | Library and sections, opens from the bottom left |

## Type

| Role | Font | Size | Line height | Spacing |
|---|---|---|---|---|
| Ticker, book title | Cardinal Fruit | 52.6px | 58.9 / 57.9 | -1.6px |
| Section display | Cardinal Fruit 300 | 137.5px | 137.5 | -4.1px |
| Footer statement | Ivar Headline | 35px | 39.2 | -1.05px |
| Body | Suisse | 16px | 24 | 0 |
| Praise | Suisse 300 | 18px | 26.1 | 0 |
| Author line | Suisse 300 italic | 21px | 27.3 | -0.42px |
| Bracket labels | Suisse Mono | 11px caps | 16.5 | 0 |
| Bars | Suisse Mono | 12px caps | normal | -0.66px |
| Wordmark | Suisse Mono | 17px | normal | 0 |

Cardinal Fruit, Suisse and Ivar are commercial fonts and need licences. The prompt uses free stand-ins: Instrument Serif, Inter Tight, Newsreader and Geist Mono.

## Colour

| Theme | Background | Text |
|---|---|---|
| Morning | `#E8E7E0` | `#191715` |
| Noon | current book's colour | current book's colour |
| Night | `#000000` | `#F7F7EF` |
| Multimedia section | `#191715` | `#F7F7EF` |

Muted text is 78% ink. Rules are 52% on light and 35% on dark.

Every book carries a background, a text colour and a cover colour. Examples: `#303328` / `#F9C350`, `#2328A0` / `#EF9E40`, `#4D1A28` / `#EBADCB`, `#18185E` / `#C1B676`. The detail view uses this palette in the Morning theme too.

## Layout at 1440x900

- Margin 16px. Header rule at y=44.
- Ticker from y=70 to y=161, masked at the outer 8% of each side.
- Hero panel: x 16 to 1409, y 162 to 876.
- Detail: panel x 16 to 852, text column x 879, 522px wide. Text sits 14px further in.
- Buy rows 41px with 1px dotted rules. Pills 118x37, radius 40px.
- Breakpoints: 900px and 1728px.

## Motion

- Most used curve: `cubic-bezier(0.22, 1, 0.36, 1)`. Layout changes: 0.6s `cubic-bezier(0.16, 1, 0.3, 1)`.
- Most common durations: 500ms, 200ms, 300ms.
- Books turn about once per panel as you scroll and hold briefly when upright (by eye).
- The canvas sits above the text, so books pass in front of the titles.

## Details worth keeping

- The highlighter is a 3D marker pen, and strokes are saved between visits.
- The magnifier is a glass lens with distortion at the rim.
- Covers sometimes flash through a woven cloth texture in the detail view.
- Printed text shows faintly through the back of each page.
- The buy row turns into the quantity control in place.
- The back link names where you came from: home, shelf or book details.
- The footer lists `llms.txt` and a JSON catalogue for AI shopping agents.

## Weak points, and what the prompt does about them

| What I saw | Response |
|---|---|
| The mobile hero was still blank after 10 seconds. A desktop book link showed no book after 6. My browser pane was hidden, which can slow pages, so test this on a real phone | Flat covers appear first, 3D fades in later |
| Nothing helps you choose a first book | Where to start |
| No search, sorting or plain list | Search, rearrange, index view |
| E-books and audiobooks send you to Amazon | All formats sold on the site |
| Highlights stay in the browser and lead nowhere | Quote cards |
| I found no visible sound control | Sound off by default, with a visible switch |

## Follow-up prompts for Arena

Use these after the first result, one at a time.

1. **If the books look like plain boxes:** "Work only on the book model. Separate the boards, spine and page block. Boards overhang the pages by 0.12. Add the hinge groove, rounded edges, cloth bump and foil that flashes as the book turns. Do not change anything else."
2. **If the scroll feels wrong:** "Work only on the hero scroll. Each book enters lying on its long side with the spine on top, turns about once, holds upright with the front cover facing me, then leaves upward in front of the ticker. The last book must become the selected book on the shelf in one continuous movement."
3. **If upgrades are missing:** "Keep everything as it is. Add items [numbers] from section 10 of the brief, complete and working."
