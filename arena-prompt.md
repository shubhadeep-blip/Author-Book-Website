# Build: a 3D bookstore for one author

Build a working website that sells the books of a single author. The books are real 3D objects. They tumble through the page as you scroll, line up on a shelf, open so you can turn their pages, and stack up in the cart. Around them sits a very quiet interface of thin rules, small bracketed labels and large condensed serif titles. When you choose a book, the whole site changes into that book's colours.

The structure and motion are modelled on stripe.press. You may not be able to open it, so everything you need is described here. Do not use Stripe's name, logo, covers, photographs, text or font files. All content and art comes from this brief.

## 1. Site config

Put these in one file (`site.config`) and read them everywhere, so the brand can be swapped in a minute. The author below is fictional demo content.

- Author / wordmark: `ILA DEVRAI`
- Author's mark: a small monogram of the letters I and D drawn as an SVG with three parallel strokes. It appears at the foot of every spine and in a small square in the top right corner of every cover.
- Currency: `INR`, formatted `₹1,099`. Default country: India.
- Contact line, social links, newsletter text: obvious placeholders.

## 2. Priorities

Build in this order. If you run short of room, drop items from the bottom. Never leave a button that does nothing or a section that says "coming soon".

1. Design tokens, header, footer bar, title ticker, three themes
2. Hero scroll with tumbling 3D books
3. The shelf
4. Book detail view with palette change
5. Openable book with page turning
6. Cart
7. "Life and work" section and footer
8. The upgrades in section 10, in the order listed

## 3. Tech

React, TypeScript and Three.js (react-three-fiber if available). CSS variables for all colours. If you can only output a single HTML file, use Three.js from an ES module CDN and keep the same behaviour.

Do not load any external images or 3D models. Covers, spines, page textures and background scenes are all drawn in code (canvas 2D or shaders). Each book also takes optional `coverImage`, `spineImage` and `sceneImage` fields that override the drawn versions, so real artwork can be dropped in later.

Real URLs for every state, working with back and forward: `/`, `/book/:slug`, `/book/:slug/page/:n`, `/cart`. Use hash routes if the environment needs them.

## 4. Design tokens

**Type** (Google Fonts)

| Role | Font | Size at 1440px | Details |
|---|---|---|---|
| Ticker and book titles | Instrument Serif | 52px, `clamp(34px, 3.65vw, 64px)` | line height 1.1, letter spacing -0.03em. Upright when active, italic when not |
| Section display title | Instrument Serif | 136px, `clamp(64px, 9.5vw, 160px)` | line height 1, letter spacing -0.03em |
| Footer statement | Newsreader | 35px | line height 1.12, letter spacing -0.03em, max width 1100px |
| Body | Inter Tight | 16px / 24px | first line of a description is indented 24px |
| Author line under a title | Inter Tight Light Italic | 21px | written as `+ by Ila Devrai +` |
| Labels | Geist Mono | 11px, uppercase | always in brackets: `[ FULL CATALOGUE ]` |
| Bars, prices, controls | Geist Mono | 12 to 13px, uppercase | letter spacing -0.04em |
| Wordmark | Geist Mono | 17px | uppercase |
| Text on book pages | Newsreader | drawn to texture | justified, with page number and running foot |

**Layout.** 16px page margin. Panels have an 8px radius. Section rules are 1px solid at about 50% ink. Rules between rows are 1px dotted. Buttons are 37px pills with a 1px outline, written `+ Open zine +`. No cards, no drop shadows on interface elements, no gradients on buttons, no icons where a bracketed word will do.

**Themes.** One small icon at the top right under the header rule. On hover, focus or tap it fans out to three choices.

- **Daylight** (default): paper `#DDE2DB`, ink `#16201B`. Soft key light from the upper left, long blurred shadows.
- **Book**: the entire site takes the current book's palette, and changes every time the selected book changes.
- **Lamplight**: background `#0B0908`, ink `#F3E9D8`. The scene is dark and a warm spotlight follows the pointer across the books. On touch it follows the last tap and drifts slowly.

Muted text is ink at 78% opacity, never lower. Theme changes cross-fade over 500ms, including the 3D lighting. Remember the choice.

**Motion.** Layout moves: 600ms `cubic-bezier(0.16, 1, 0.3, 1)`. Small moves: 300ms `cubic-bezier(0.22, 1, 0.36, 1)`. Colour: 500ms ease. 3D objects ease towards a target every frame with frame-rate independent damping, so nothing snaps.

## 5. Fixed frame

These stay on screen on every view.

- **Top left:** wordmark. Under it, across the full width at y=44, a 1px rule. Under the rule, a label for the current section, which swaps as you scroll: `[ NEW AND SELECTED ]`, `[ FULL CATALOGUE ]`, `[ LIFE AND WORK ]`, `[ FOOTER ]`.
- **Top right:** `[ CART 0 ]`, then the country code with a small arrow (`IN ▾`) that opens a compact scrolling country list. The cart label inverts (ink background, paper text) when it holds something.
- **Title ticker**, y 70 to 160: every book title on one horizontal line, looping endlessly, with a tiny format note such as `(Hardcover)` raised after each. The current title is upright, centred and full strength. The others are italic and fade out through a mask at both screen edges. The line slides as the current book changes. Clicking a title goes to that book.
- **Bottom left:** `[▸] THE ORCHARD KEEPS COUNT`. The words open the site menu upward as a two-column panel about 720px wide: `LIBRARY` lists every book in dotted rows, `SECTIONS` lists the rest. The `[▸]` control reads the opening line of the book aloud with the browser's speech synthesis, and hides if that is unavailable.
- **Bottom right:** `OPEN BOOK [+]` and `VIEW DETAILS [+]`, changing to `[-]` when open.

## 6. The 3D stage

One fixed, transparent, full-window canvas for the whole site. It sits **above** the page text and ignores pointer events except over a book. This matters: books pass in front of the ticker and the header as they move, which is the signature of the design.

Camera: perspective, field of view 18°, at z=54, looking at the origin. That gives about 17.1 units of visible height. The long lens keeps books looking like product photography rather than game objects.

**Book model**, built from geometry, not a box with six images:

- Height 11.3 and width 7.6 when facing the camera. Thickness is 1.0 to 2.1, taken from page count.
- Front board, back board and spine as separate thin slabs with slightly rounded edges. The boards overhang the page block by about 0.12.
- A visible hinge groove running down the cover next to the spine.
- Page block in warm off-white with fine horizontal striping, slightly inset.
- Cloth bump texture on the covers. Foil areas use a metalness and roughness map so they flash as the book turns.
- Patterned endpapers inside both boards, drawn from the book's own motif.

Lighting: one shadow-casting key light, a weak cool fill and a low ambient, with soft-edged shadows. Books cast blurred shadows onto a shadow-only plane behind them.

**Hero.** Four featured books: *The Orchard Keeps Count*, *Nine Rooms Without Doors*, *Hunger, Measured*, *Slow Trains East*, in that order. The last one is the middle book on the shelf, which the hand-over below depends on. Each gets a rounded panel filling the space below the ticker (at 1440x900: x 16 to 1409, y 162 to 876), showing that book's scene. Panels scroll past with a 16px gap between them, clipped at the ticker line. Scroll drives each book, forwards and backwards:

1. It enters from below lying on its long side, spine on top, back cover facing you, tipped away.
2. It rolls and turns through roughly one full rotation as it rises.
3. It rests in the middle with the front cover facing you, turned so the spine shows on the left, tipped so the bottom edge of the pages shows, and leaning about 10° with its top to the left. It fills about 80% of the panel height. Give this position a short scroll plateau, so it holds before moving on. Start from yaw 24°, pitch -16°, roll 10°, then adjust the signs and amounts until it matches this description.
4. It leaves upward, passing in front of the ticker and header, showing its bottom page edge.

The resting book also turns a few degrees towards the pointer.

**Scenes.** Each panel background is a painted landscape made in a shader: layered noise with domain warping, visible brush-like strokes, a clear horizon and foreground. Push the red and blue channels apart slightly, so parts of the painting drift into violet and green. Add fine canvas grain. Each scene is specific to its book (section 11). It must read as a painting of a place, not as an abstract gradient.

**Hero to shelf.** The last featured book does not leave. As its panel scrolls away, it straightens to face the camera while the other eight spines slide in, four from each side, and close around it. This must be one continuous movement of the same object.

## 7. The shelf

All nine books stand in a row, spines facing you, evenly lit, on plain paper with one soft shadow below. Perspective shows a sliver of cover on the inner side of each. Spines are about 10.7 units tall with almost no gap. Spine text reads top to bottom: author, title, monogram.

Nine books do not fill a wide screen, so let the row end naturally in open space and never repeat a book. After the newest book, leave one empty place the width of a spine, marked with a dotted outline and the vertical label `NEXT, IN PROGRESS`. Clicking it goes to the newsletter field in the footer.

The selected book stands in the middle, turned to show its full front cover, slightly nearer and larger, with a clear gap on each side.

- Click a spine, press the left or right arrow, swipe, or drag the row to select another. The old book turns back to spine as the new one turns to cover, and the row slides to keep the selection centred.
- Hovering a spine pulls it forward a little and tilts it.
- Clicking the selected cover opens the book.
- Expose it to screen readers as a listbox with real option names.

## 8. Book detail (`/book/:slug`)

The page takes on the book's palette: background, text, rules and header. The scene panel shrinks to the left 60% (x 16 to 852) with the book moving smoothly into it. The right column (x 879 to 1401) slides in and scrolls while the left stays pinned. At the top of the column sits `← [ESC] TO SHELF`, naming wherever you came from. Escape does the same.

Right column, each block under a rule and a bracketed label:

1. `[ MANUSCRIPT ]`: title and author line
2. `[ DESCRIPTION ]`: the blurb
3. Buy rows, 41px tall, full width, separated by dotted rules, the whole row clickable: `Hardcover — add to cart   ₹1,099`, `Paperback`, `E-book`. Hovering fills the row with ink at 10%. After adding, the row inverts and becomes `Hardcovers in cart: 1 ▾` with a round remove button and the price.
4. `[ READING TIME ]`: worked out from word count at 240 words a minute, for example `6 h 40 min, or about seven evenings`

Then full width:

5. `[ PRAISE ]`: two columns of quotes, each with a large opening quote mark, name, quote and role. Use text that is plainly a placeholder, such as "Placeholder. Replace with a real review." Do not invent reviews, ratings, awards or sales figures.
6. `[ COLOPHON ]`: dotted rows for details (trim size, pages, words, weight), typefaces, materials and techniques. On the right, a gallery of five angles rendered from the 3D model with thumbnails numbered `01` to `05`.

Keep scrolling and the next book's detail follows. The palette changes at the boundary and the URL updates.

**Magnifier.** A small icon in the panel's top right corner turns the pointer into a large round glass lens (about 330px, thin dark rim, bright highlight on the edge) that magnifies the book beneath it with slight distortion at the rim.

## 9. Open book and cart

**Open book.** `OPEN BOOK [+]` swings the front cover open and brings the book forward, wide enough to read. Patterned endpaper on the left, then title page, dedication, contents and six pages of text.

- Pages bend. Use a plane with at least 24 vertical segments, and curl it so the free edge leads and the middle bows mid-turn. No flat, rigid flips. A turn takes about 900ms and reads correctly in both directions.
- Page paper is warm and slightly textured, darker towards the gutter, with a faint mirrored ghost of the text on the reverse.
- Controls sit centred under the book: `[ ← ]  8 – 9  [ → ]`, magnifier, two highlighter swatches (pink and yellow), `[ X ]`. Arrow keys, swipe and clicking a page edge also turn pages.
- Choosing a highlighter brings in a 3D marker pen that follows the pointer. Dragging leaves a translucent stroke fixed to the page. Strokes persist in localStorage.
- The page number is part of the URL, and clicking it copies a link to that spread.
- Soft page-turn sounds made with Web Audio (filtered noise). Off by default, with a visible `[ SOUND OFF ]` control.

**Cart** (`/cart`). Same split layout. On the left, a landscape scene with every book in the cart lying flat in a stack, spines towards you. Each copy drops in from above and settles. Removing one lifts it out and the stack closes up. On the right: `Cart` as a serif title, then rows with quantity and remove, subtotal, shipping estimate for the chosen country, estimated total, a promo code field and a `PROCEED TO CHECKOUT` pill. Checkout opens a plain panel saying this is a demo and payment is not connected. Do not build card fields. The empty cart says `Nothing here yet.` with a link back to the shelf. The cart persists.

**Life and work** (dark section, background `#17130F`, text `#F3E9D8`, below the shelf). Display title `Life and work:`, one short paragraph, then a horizontal draggable strip of wide 16:9 panels, one active at full strength and the rest dimmed: a filmed reading, an audio interview, a workshop, a notebook. Draw a distinct still for each. Below the strip, the active item's title, description, runtime and date. Under that, a horizontal timeline from 2011 to 2026 with a tick for each book. Clicking a tick jumps to that book.

**Footer.** `[ FOOTER ]` label, a large Newsreader statement of about 40 words on what the author writes about, a newsletter field with an underline only and a `+ Submit +` pill with real validation and success states, then small print in mono.

## 10. Upgrades

These go beyond the reference. They exist because this shop has one author, so the visitor's real questions are "where do I start?" and "what is it like to read this person?"

1. **Where to start.** `[ WHERE TO START? ]` sits next to the section label on the hero and shelf. It opens a strip with two questions answered by tapping words, not a modal quiz. *I have:* an evening / a week / a month. *I want:* a story / something true / lines to keep. The answer slides the shelf along and pulls that book out, with one sentence on why. Mapping: lines to keep → *A Grammar of Rain*. Something true → *Letters to a Locked House* for an evening or a week, *Hunger, Measured* for a month. A story → *The Understudy's Moon* for an evening, *Nine Rooms Without Doors* for a week, *The Salt Ledger* for a month.
2. **Rearrange the shelf.** Above the shelf: `ARRANGE BY  YEAR / COLOUR / LENGTH / FORM`. The books lift, pass each other in depth and settle into the new order, staggered by 40ms. The selected book stays selected.
3. **Flat index.** `[ SHELF / INDEX ]` switches the 3D row to a plain table of title, form, year, pages, price and an add button. It is also the fallback when WebGL is missing.
4. **Signed and inscribed copies.** On hardcovers, `+ Have it inscribed +` lets the buyer type a name and up to 60 characters. The 3D book opens to its title page and the words appear there as they type, in the Caveat font in blue-black ink. The inscription shows on the cart line.
5. **Notes in the margin.** Some phrases in the sample pages have a fine dotted underline. Tapping one writes a short handwritten note from the author in the page margin. Two notes per book, for example: "I cut this paragraph four times. It kept coming back."
6. **Keep a line.** Selecting a sentence in the open book offers `+ Keep this line +`, which makes a quote card in the book's palette with its motif, to download as a PNG or copy.
7. **Bookmark.** The site remembers the last page read. A ribbon in the book's ink colour hangs from that book on the shelf, and `OPEN BOOK` becomes `CONTINUE, P. 9`.
8. **Estuary Trilogy set.** When all three trilogy novels are in the cart, a slipcase slides over them in the stack and the set price (10% off) applies. With two of the three, one quiet line names the missing book.
9. **Search.** `/` opens a one-line search over titles, forms and themes, in the same mono style.

## 11. The books

Default shelf order is by year. `bg` and `ink` are the site palette. `cover` is the cloth colour. Foil uses the ink colour unless noted.

| Slug | Title | Form, year | Pages | Words | Hardcover | bg | ink | cover |
|---|---|---|---|---|---|---|---|---|
| salt-ledger | The Salt Ledger | Novel, 2011, Estuary Trilogy 1 | 312 | 96,000 | ₹799 | #16302F | #F0C9A4 | #1E4A47 |
| grammar-of-rain | A Grammar of Rain | Poems, 2012 | 128 | 18,000 | ₹499 | #C9D6DF | #1B2A41 | #DCE5EA |
| cartographers-debt | The Cartographer's Debt | Novel, 2014, Estuary Trilogy 2 | 388 | 121,000 | ₹899 | #3A1226 | #F2B8C6 | #5A1B39 |
| understudys-moon | The Understudy's Moon | Stories, 2015 | 224 | 64,000 | ₹699 | #14143A | #E6E0FF | #1E1E55 |
| slow-trains-east | Slow Trains East | Novel, 2017, Estuary Trilogy 3 | 436 | 138,000 | ₹999 | #F2B134 | #2A1A0A | #E9A11F |
| letters-to-a-locked-house | Letters to a Locked House | Essays, 2019 | 256 | 71,000 | ₹749 | #E3D9D2 | #7A1F1F | #EFE6DF |
| nine-rooms | Nine Rooms Without Doors | Novel, 2021 | 344 | 104,000 | ₹899 | #E9B7A1 | #3B1420 | #E4A48A |
| hunger-measured | Hunger, Measured | Non-fiction, 2023 | 288 | 82,000 | ₹849 | #222222 | #FF6A4D | #2B2B2B |
| orchard-keeps-count | The Orchard Keeps Count | Novel, 2026, new | 408 | 127,000 | ₹1,099 | #1D3B22 | #F4D35E | #2C5530 |

Paperbacks cost 55% of the hardcover price and e-books 35%, rounded to end in 9.

Each cover carries one bold idea, drawn precisely, with small type. The title and author sit in a corner, not centred. Continue the art around onto the spine and back.

| Book | Cover art | Scene | Opening line |
|---|---|---|---|
| Salt Ledger | Forty horizontal tide lines of varying weight, half a copper sun behind them | Salt pans at low tide, dusk | "The year the river moved, my grandmother kept two sets of books." |
| Grammar of Rain | Hundreds of short vertical strokes with one clear circle left dry | A flat city roofline under monsoon cloud | "Begin with the verb. The rain always does." |
| Cartographer's Debt | Dense contour lines in pink foil, one summit missing | Purple hills, a switchback road | "He sold the same valley to three governments." |
| Understudy's Moon | Phases of the moon in an arc, one of them a stage spotlight | An empty open-air theatre at night | "On the nights she was not needed, she was perfect." |
| Slow Trains East | Rails converging on the horizon, crossed by signal bars | A yellow plain with a single line of track | "The timetable was the only fiction everyone agreed on." |
| Letters to a Locked House | The folds of an opened envelope and one wax-red circle | A shuttered house behind overgrown trees | "I still have the key. It is the lock that left." |
| Nine Rooms | Nine nested off-centre rectangles like a floor plan, one filled dark | Terracotta courtyards in hard noon light | "The house was finished before anyone asked how to leave it." |
| Hunger, Measured | Ruler ticks along every edge, one long orange mark | A threshing floor and grey sky | "A calorie is a unit of heat. It says nothing about waiting." |
| Orchard | Off-centre tree rings in gold foil, one ring broken | An orchard in late green light | "Every tree here has a number, and one of them is mine." |

Write a 70-word description and about 500 words of original sample text for each book, continuing from its opening line. Plain, specific literary prose.

## 12. Copy

Short and plain, as if a person at a small press wrote it. Buttons say what they do. Avoid "discover", "immerse", "journey", "curated" and exclamation marks.

## 13. Loading, mobile, access

- **Never show a blank page.** Header, ticker and a flat drawn cover in the resting position appear at once as ordinary HTML and CSS. The 3D book fades in over the top when it is ready.
- Cap pixel ratio at 2. Draw full textures only for the selected book and its neighbours, with smaller ones for the rest. Stop rendering when nothing moves or the tab is hidden. Aim for 60fps on a laptop and 30fps or better on a mid-range phone.
- **Below 900px:** one column. The scene panel takes the top 60% of the screen with text below it. On the shelf, one book faces you with a spine showing on each side, moved by swiping. The open book shows one page at a time. A slim buy bar with format and price stays at the bottom of the detail view. Tap targets are at least 44px. No sideways page scroll.
- `prefers-reduced-motion`: no tumbling, books cross-fade between resting positions, pages change instantly.
- Everything works by keyboard with a visible focus outline. The 3D canvas is hidden from screen readers and every book, price and control exists as real HTML.

## 14. Check before you finish

- Scrolling down and back up plays the hero in both directions without jumps, and the last hero book becomes the selected shelf book.
- Books pass in front of the ticker, and nothing covers a button.
- Every cover is recognisably different at thumbnail size, and no text on a cover, spine or page is mirrored, stretched or cut off.
- The palette changes everywhere at once, including header, menu, cart and country list.
- Opening a page link directly, using back, and refreshing in the cart all work.
- Layout holds at 1440, 1024 and 390px wide. The console is free of errors.
