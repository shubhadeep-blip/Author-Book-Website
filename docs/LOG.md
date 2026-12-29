# How this site was made

The design and development log, from the first evening to the pitch. [`HANDOVER.md`](HANDOVER.md) says where the work stands today, [`PRD.md`](PRD.md) says what the site is and why. This file says how it came to be: what was made each day, what was tried and dropped, and what was hard.

**It is a concept.** The author has not agreed to it. Nothing here was written, chosen or approved by him.

---

## In short

| | |
|---|---|
| Made in | Five days, 25 to 29 December 2026 |
| Books | 17, each a 3D book with its own cover, spine and colours |
| Languages | English and Bengali, one tap apart |
| Light | Two: day, and night from 10 PM to 5 AM in Kolkata |
| Screens | Designed for each: computer, tablet, phone upright and sideways |
| Pages | Home, a page for every book, audio stories, tonight's story, cart, checkout, login, account |
| Built with | React, TypeScript, Vite, Three.js. No server and no database |

## The idea

**A bookshop that behaves like late-night radio.** Many of his readers met him through audio stories, at night. So the site has a clock in it: at ten in the evening, Kolkata time, the light goes down, other books come forward, and a free story opens until five.

Everything else follows from four choices.

1. **The books are the pictures.** No stock photographs and no banners. Each book fills the window with its own colour, its own painting and its own title.
2. **Editorial and minimal.** Few things on a screen, one filled button, plenty of air. What matters is larger, not louder.
3. **Bengali first-class.** Titles stand in heavy, narrow Anek Bangla, never slanted, never squeezed, with room for every sign above and below the line. English is set in Geist, light and quiet.
4. **Calm.** Things start quickly and come to rest slowly. Nothing bounces, and there is never a jump scare, although many of the books are horror.

---

## Day by day

### 25 December: the first version

- A shop for one author with 3D books that tumble as you scroll, a shelf, a cart and the ten o'clock light. The structure was studied from Stripe Press, then taken further from it every day after.
- Redrawn the same evening: every book floods the whole window in its own ink, with its painting printed into the ground.
- English set in Geist.

### 26 December: from shop to magazine

- The home page laid out as spreads: genres, where to start, heard it, tonight, signed copies, about him, footer.
- More air, fewer pieces on each screen. One font to a script, instead of three in all.
- Work for each frame cut by half: nothing is drawn that is at rest or out of sight.
- Poster titles whole and centred above the book. Before, they parted around it, at uneven heights.
- **One scroll turns one book**, on the four posters and the shelf. Before, a hard scroll skipped two or three.
- Taken out: the radio dial, and a rail with years. Both were clever, and both made the page feel tight.

### 27 December: character

- The lamp: it hangs in the header and stands in the footer, and its string can be pulled.
- Four footers made and compared; one with the lamp was chosen, then built again with him at his desk.
- His years as one shelf: every book stands with its spine out, and the books of the year turn to face you.
- Real recordings of pages, books and a pull-chain lamp, in place of made-up sounds.
- A way back on every page, to the exact place you came from.
- An audit of every section and every word. English went from twenty sizes of type to seven. Clever headings became plain ones. A section with only a painting made way for an offer of three horror books.
- The genres in three new versions; the magazine, a page to each genre, was chosen.
- The checkout became a real page. It checks what is typed, like a real one, and forgets it.
- The first book came to be seen in about 3 seconds instead of 9 on a slow phone, in our tests.

### 28 December: phones

- Phones and tablets gone through section by section, with nothing taken away: the same words and movements, made lighter.
- Scrolling on phones changed hands. Our code and the phone had both been moving the page; now the phone does it alone, and one swipe is one book.
- The checkout made calmer: three strengths of words, and logos of UPI apps to tap.
- A login without a password, and an account with orders, bookmarks and an address. A concept: nothing leaves the page.

### 29 December: the last round

- Tested in Safari's own engine as well as Chrome's. It showed four faults Chrome had never shown, among them titles that stood off centre in Bengali. All mended.
- Google and Apple first in the login, the email below them.
- **Books by year: one scroll, one year.** A swipe used to jump two or three years on a phone. The same happened with a trackpad on a computer. Both are mended. On a phone, the covers of a full year now overlap; a tap brings one forward.
- The three horror books about a third larger on phones.
- **A preloader.** The first four ideas were a lamp that warms up, his 17 books being put on a shelf, a cloth cover that opens, and a clock that goes round to Kolkata time. None was right. The one that stayed follows the opening of theartofdocumentary.com, with books in place of film stills: his name and a count to 100% part, his books go by, the one on the first poster stops between crop marks, and that frame opens into the site. One variation was built beside it: the books from right to left, his name above them and the count below, and his name flying to its place in the header at the end. The team compared the two and kept the first.

- **The sounds, built again.** Each thing on the site that is touched was named first (a leaf, a board, a shelf, a felt pen, a chain, a box), then given a real recording of just that: 46 of them, all in the public domain. Links, prices and forms stay silent.

### 30 December: one front door

- The site opens with *Ghumghat* for everybody. Until now it opened with four horror books by night, which looked clever and read as a mistake: two people sent each other the same link and saw different sites.

---

## Tried and dropped

Kept here so that nobody has to try them twice.

| What | Why it went |
|---|---|
| A radio dial for moving between books | Took a line of the window all the time, for something a scroll does better |
| A rail with all the years | Made the middle of the page feel tight |
| Titles that part around the book | Never level, never evenly spaced |
| Locking the scroll everywhere | Right for the posters, tiring below them. The lower part scrolls freely, but for his years |
| Three or four years on screen at once | Cut-off numbers and covers running together |
| Heavy English headlines | Shouted over the Bengali titles, which should lead |
| Made-up sounds | Did not sound like paper, or like books |
| Other books on the posters by night | The same link has to open the same site for everybody. The light may change, the books may not |
| Sounds from the big free libraries (Pixabay, Mixkit) | Their terms don't allow the files to be passed on by themselves, and this repository is public. Freesound's public-domain ones may go anywhere |
| One loudness for every sound | What only scrolls by has to be half as loud as what a hand does, or it tires |
| The checkout as a pop-up | An order needs a page of its own |
| A password on the site | One more step between him and the demo |
| Preloaders with a lamp, a shelf, a cloth cover, a clock | Little scenes of their own, that ended before the site began. The one that stayed turns into the first poster |
| Poetic names for sections | "Browse by genre" is understood at once |

## What was hard

**Smooth 3D on ordinary phones.** The book in front is prepared first and the others a little at a time. A frame that would look like the last is not drawn again. If a phone can't keep up, it gets fewer pixels, not fewer frames. If 3D is not there at all, flat covers take its place and everything still works.

**One scroll, one step.** A wheel, a trackpad, a finger and a keyboard all say "scroll" differently. A computer's wheel is counted by our code. On a phone the browser stops the page itself, at places we laid down for it, and Chrome and Safari need those places handled differently.

**Bengali letters behind a book.** A sign under a letter changes the word: hide it, and *phul* (flower) reads as *phol* (fruit). So the site measures the ink of every title and keeps the book clear of those signs.

**The address bar of a phone.** It slides away in the middle of a scroll and changes the height of the window. Everything that fills the screen had to be told not to follow it.

**The preloader itself.** It must move smoothly while the phone is busiest. So it is drawn before any other code arrives, and moves only in ways the graphics chip can do alone. Its last cover is a flat picture and the first book of the site a 3D one: they change places in the same spot, in the same size and the same light, so that nobody sees it happen. In the variation his name does the same: it is there twice, dark on the ground and light in the header beneath, and both fly at the same pace, so that the edge of the opening frame seems to colour it.

## How it was tested

- Five sizes of window and more, from 320 to 2560 pixels wide, in both languages, by day and by night.
- By hand-like swipes of four strengths, wheel, trackpad and keyboard, several times over: some faults came once in ten.
- In Chrome's engine and in Safari's.
- With animations turned off, by keyboard alone, and with an automatic check of contrast, names and sizes for people who use a screen reader.
- With a slow network, a slow processor, no graphics card, and the 3D file missing.

**Not tested yet:** real phones in the hand, beyond the ones the team used, and Facebook's own browser. Nor has a fluent reader gone over all the Bengali.

## What is real and what is not

| Real | Made for the demo |
|---|---|
| His name, his books, their titles, covers, years and most prices, from public pages | The offer of three books for 10% less, and the price of a signed copy |
| The time in Kolkata, and with it the light | The shop: the checkout, the login, the account and the email forms send and keep nothing |
| The sample pages are Rabindranath Tagore's, out of copyright, and say so | Spines and backs, drawn from the colours of the covers. One spine is real |

Covers belong to their publishers. His photograph comes from a public poster, and is used nowhere but here. The paintings and their credits are in `src/scenes.ts`.

## Next

What is left before the pitch, and what waits for his yes, is in the hand-over, sections 1 and 3.
