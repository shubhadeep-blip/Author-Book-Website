# Hand-over: start here

Last updated 30 December 2026. It is brought up to date with every "Good to go" (section 9), so the next person can pick it up.

[`PRD.md`](PRD.md) says what the site is and why it works as it does. [`LOG.md`](LOG.md) tells how it was made, day by day, and what was tried and dropped. This file says where the work stands, what has been settled, and what comes next.

**This repository is public.** Never put passwords, email addresses, phone numbers or private messages in it, commit messages included.

---

## 1. Where it stands

A pitch demo for the Bengali author Sayak Aman, who has **not agreed to it yet**. Ready by 10 January 2027, shown to him **before 18 January**, because the Kolkata Book Fair starts on the 22nd.

- **Live:** https://sayakaman.vercel.app. Anyone with the link can open it. Search engines are told to stay away.
- **All twelve parts of the demo are built** (PRD, section 5), in English and Bengali, by day and by night, on desktop, tablet and phone.

### Latest turns

Newest first, one line or two each. Keep the last ten.

- **30 December 2026, after midnight.** The site opens with *Ghumghat* for everybody. It used to choose by the hour in Kolkata: from ten at night until five, and with the lamp set to night, it opened with four horror books instead. So the two of us, one by day and one by night, saw two different sites. The light still changes at ten; the books no longer do. The preloader ends on *Ghumghat* too, and its cover by night was matched to the 3D book again.
- **29 December 2026, in the evening.** The sounds, gone through one by one. The old ones were measured first: pages thin and uneven, a picked-up book so soft that nobody could hear it, and most things on the site had no sound at all. Now 46 public-domain recordings make a sound for each thing that is touched, listed in the PRD (section 13, "Access and safety"). They fall when the picture does, are equally loud to the ear, and never pile up. A thick book lands heavier than a thin one, crickets are heard by "Tonight", and at ten a clock strikes ten. Still off until somebody turns it on. Nothing on screen changed.
- **29 December 2026, in the afternoon.** The last edits before the pitch. Books by year: one scroll is one year, on phones and with a trackpad on a computer, where the same fault was found; on a phone the covers of a full year overlap, and a tap brings one forward. The three horror books are about a third larger on phones. A preloader, after the opening of theartofdocumentary.com, which the team pointed to: his name and a count to 100% part, his books go by, the one on the first poster stops between crop marks, and that frame opens into the site while the flat cover turns into the 3D book. Behind it the books of all four posters are got ready. Four earlier ideas for it were turned down. A second version was built and compared, with the books from right to left; the team chose this one, from bottom to top. And a log of the whole design and development, `LOG.md`.
- **29 December 2026, by day.** Phones, after trouble on a real one, and this time tested in Safari's own engine as well, which had never been done. It found four faults Chrome never showed: the big titles were measured in the wrong width of the font, so with the site in Bengali they stood up to 80 px off centre, cut off at the edge, and in English in different sizes; the page jumped by itself when a finger touched the third book, the fourth or the shelf; "Read next" had no covers; on a computer, in Bengali, the arch over the free story turned square as it opened. All mended. All four posters now have one size of title on every screen, the computer included, and a book's name stands clearly above its description everywhere. The login puts Google and Apple first and the email below them. They are part of the concept: nothing of theirs is opened or connected.
- **29 December 2026, after midnight.** Log in and sign up, as a concept like the checkout: an email address, a 6-digit code, no password. Behind it an account with orders, where you stopped reading, and the address. It is in the header and the menu, fills in the checkout, and can keep an order after paying. Buying still needs no account. Nothing is sent or saved, and a reload forgets it all. The rest of the site is as it was.
- **28 December 2026, in the evening.** Scrolling on phones, after trouble was reported from a real one. Found in tests: when the address bar slid away, the page could be thrown back to the shelf, and our code and the phone both tried to move it. Now the phone turns the posters itself, one swipe one book. The phone footer was turned over, so that the site ends on his name, him and the lamp. The checkout was audited and made calmer on every screen: three strengths of words, logos of four UPI apps to tap, no descriptions under the other ways to pay. The price of the three horror books is smaller. Otherwise the home page on a computer is as it was, but for slightly darker small print in two places.
- **28 December 2026, by day.** Phones and tablets, section by section; the site on a computer was left as it is, and compared picture by picture to prove it. The posters and the shelf now scroll with the finger instead of behind it, nothing is drawn while they leave, and the address bar no longer opens gaps. Genres fill the page on phones and tablets, large tablets held upright get the tablet's layout, one swipe on the shelf is one book, and no sign of a Bengali title hides behind its book there; for that, titles on tablets and sideways phones are a little smaller. The one change on a computer: with animations turned off, a hard scroll no longer runs past the shelf. Tested on simulated phones only (section 3, point 1).
- **28 December 2026, after midnight.** The genres were built again as a magazine, a page to each genre, which the team chose out of three new versions (the others are kept, below). The checkout is a real page now instead of a pop-up. The footer fits one window, nothing in it is cut off or touches, it has links and a way back to the top, and by night it is a dark room where only the lamp shows the brick wall. Two old faults went with it: pop-ups gave the keyboard its place back nowhere, and on a phone "back" missed the place by a third of a window.
- **27 December 2026, later still.** "Let's go" was settled as the words for catching up at the start of a turn, and written into `CLAUDE.md` so neither Claude mistakes it for "Good to go", which publishes.
- **27 December 2026, at night.** An audit of every section and every word. English now has seven sizes of type instead of twenty; Bengali kept its own. Prices are bold. "Signed by Sayak" has a straight book and a button to buy. "Tonight" says at one glance what it is. The painting gave way to three horror books for 10% less. "Where to start" has a heading and two lists. Clubby names became plain ones ("Browse by genre", "Audio stories"). The footer was built again: a new cut-out, a brick wall, his name beside him.

### Waiting for an answer

- **The preloader is chosen** (29 December 2026): the books from bottom to top. The other, from right to left, is kept until the clean-up in case of second thoughts: https://sayakaman.vercel.app/?load=2. To bring it back, change `row: asked === "2"` to `row: asked !== "1"` in `index.html`. To delete it: what is only for it is marked `data-row` and `ROW` in `index.html`, and `fly()` in `src/opening.ts`.
- **The preloader on a real phone.** It was looked at in Chrome and in Safari's engine, on a computer. Does it run smoothly there, and does it take too long on mobile data? It plays for about two seconds and opens for one more; with a slow connection it waits, for six seconds at most. `?load=0` in the address leaves it out.
- **The new Bengali words.** Several headings and lines were rewritten to match the plain English ones: the genres, "Where to start", "Tonight", "Signed", the horror set, the footer, the whole checkout, and now the login (also "Continue with Google") and the account. A fluent reader should look at them.
- **The Google and Apple marks** on the login belong to them. The real login would use their official buttons, and follow their rules for them.
- **The UPI logos.** Three come from open sets of icons. BHIM's was drawn by us, its colours from memory: compare it with the real one. All four belong to their owners; the real shop would take them from its payment company.
- **The offer of three books.** 10% off is our own suggestion (PRD 9.4), and he has not seen it. It is one number: `SET.off` in `src/site.config.ts`.
- **His photograph.** It was cut from a public event poster, and we don't have the rights to it. Ask him for one of his own: a larger one would also be sharper. It is `src/assets/him/sayak-aman.webp`: cut out by hand along his outline, on nothing, and otherwise as it was taken. A new one needs the same crop, with his arm reaching the left edge.
- **Whether the magazine stays.** It was chosen on a phone. If it feels odd on a computer, it is to be tuned, or the contents page shown instead. Compare all four with the buttons at the bottom of https://sayakaman.vercel.app/?try, or one by itself: [contents page](https://sayakaman.vercel.app/?rooms=1), [catalogue](https://sayakaman.vercel.app/?rooms=3), [as it was](https://sayakaman.vercel.app/?rooms=4). To show another to everyone, change `rooms: 2` in `SHOWN` in `src/site.config.ts`.
- **The footer is chosen** (28 December 2026): the one with him and the lamp. The one before, with only his name, is kept until the clean-up in case of second thoughts: https://sayakaman.vercel.app/?footer=5. To bring it back, change `footer: 1` in `SHOWN` to `footer: 5`.
- **Once the genres are final too,** delete `src/try.tsx`, `SHOWN`, and the versions not chosen in `src/sections/rooms/` and `src/sections/footers/`, with their styles and pictures.

## 2. Run it

Needs Node 22.

```bash
npm ci
```

```bash
npm run dev
```

Before every commit, check the types and the build:

```bash
npx tsc --noEmit -p . && npm run build
```

**Anything pushed to `main` goes live** within a minute or so, by itself (Vercel). Work on a branch: every branch gets its own preview from Vercel, which may ask for a login to the team there.

## 3. Next, in this order

1. **Try it on a real Android phone and an iPhone**, on mobile data and inside Facebook's browser. The scrolling was mended twice in December 2026 after trouble on a real phone, the second time with Safari's own engine. That engine ran on a computer, not on an iPhone. Look at four things: does one swipe turn one book, does anything jump when the address bar slides away, does a hard flick back up end at the shelf, does the phone get warm.
2. **Listen to the sounds** on a phone and on good speakers. They were built again on 29 December and tested one by one, but by measurement: Claude can't hear. Is anything too loud, too soft, or simply wrong? One number each: `LEVEL` in `src/audio.ts`.
3. **Have a fluent reader check the Bengali** on covers, spines, buttons and pages.
4. **Look at the genres on a computer and settle them** (above), then clean up.
5. **Rehearse the pitch** (PRD, section 18). Menu → "For the meeting" sets the clock to ten seconds before ten, so the light goes down in front of him.
6. **Decide how the link looks when it is sent.** In WhatsApp or Messenger it now shows bare text: there is no picture and no line for it. If he is to get the link by message, that is the first thing he sees. It would have to say that it is a concept.
7. **Take a film of the site along,** on the phone or laptop used for the pitch, in case there is no internet in the room.

### Only after the team says yes

Each of these was thought of and put aside. Ask before starting one.

- A real login. It needs a service that sends the codes, a privacy page, and his yes (PRD 9.2)
- Other Bengali fonts
- A README
- A design system document (`stripe-press-analysis.md` was measured for it)
- A better picture of the *Bhasanbari* cover: the one here is small and soft
- Photographed spines and backs. Only *Hawar Raat* has a real spine; the others are drawn from the cover's colours

## 4. Rules that must not be broken

He has not agreed to anything, so these matter more than any design point.

- **Never write prose, quotes, dedications or notes and present them as his.** The sample pages use Rabindranath Tagore's "Kshudhita Pashan", which is out of copyright, and must keep naming him (`src/standIn.ts`).
- **His photograph is not ours.** Don't alter his face or body, and use it nowhere but in this demo.
- **No payments and no personal details.** The checkout looks real and is not: it checks what is typed, then forgets it. It must keep saying so at the top and after paying, and must never ask for a card or an account number. The email forms send nothing. **The login is a concept too:** the account is in the memory of the open page and nowhere else. Don't store it, not even in the browser, and don't connect it to a service before he has said yes.
- **Hidden from search engines** (`index.html` and `vercel.json`).
- **The footer always says "Concept, not an official site."** Every version of it.
- Covers belong to the publishers. If he says no, take the site down.

## 5. Settled: please don't reopen

| | |
|---|---|
| English font | **Geist**, nothing bolder than medium (500), except prices. His name and the count in the preloader are in its sister, Geist Mono, as the team asked; nothing else is |
| Bengali font | **Anek Bangla**, titles at weight 800 and 75% width. Weight, width and size are not to be changed |
| Sizes of English | Seven, `--s-small` to `--s-show`, at the top of `src/index.css`. Use one of them; don't add an eighth (PRD, section 11) |
| Prices | Bold (700, Bengali 800) where something is bought; plain in a list that is added up. Money off: old price struck through, new one bold |
| Buttons | Four kinds: filled, outlined, underlined, round. One filled one to a screen |
| Poster titles | All four in one size on every screen, whole and centred above the book, by day and by night |
| A book and its description | The name leads: larger or stronger. The description under it is smaller and a little paler |
| Login | Google, then Apple, then the email. No password |
| Scrolling | **On the four posters, the shelf and his years, one scroll is one step**, however hard the flick. Everything else scrolls freely |
| Phones and tablets | Animations and words are the same as on a computer: make them lighter, don't leave them out |
| First poster | ***Ghumghat*, for everybody, at every hour, on every screen.** After it Sayaknama, Taldighite Bhasiye Debo, Bhalobesechhilo Jara. Another first book: `opening` in `src/site.config.ts` and `.o-star` in `index.html`, both |
| Order of the books | One order everywhere: `SHELF` in `src/site.config.ts` |
| Way back | Every nested page has one, top left, and it returns to the exact place |
| Timeline rail and radio dial | Taken out: they made the middle feel tight |
| Password | Taken off on purpose |

## 6. How it should look and feel

- **Editorial and minimal.** Few pieces to a screen, one filled button, plenty of air. Generous space below the shelf, none on the shelf itself.
- **Books and pages like real print.** Never low-end 3D.
- **Calm movement.** It starts quickly and comes to rest slowly. Nothing bounces, nothing is sudden.
- **Controls that are a pleasure to use:** the lamp's string can be pulled, the years turn like a counter.
- **The footer must not look like a company's.**
- **Bengali** never gets tightened letters, slanted letters, capitals or letter-by-letter movement, and needs more height between its lines than English does.
- **Words are plain before they are clever.** A teenager should get every heading at once (PRD, section 12).

## 7. Where things are

React 19, TypeScript, Vite 7, Tailwind 4, Three.js through react-three-fiber, Motion and Lenis. There is no server and no database.

| To change | Look in |
|---|---|
| Books, prices, rooms, stories, order, which genre section and footer show | `src/site.config.ts` |
| The genres on the home page, all four versions | `src/sections/rooms/` |
| Checkout, and what an order costs (the cart uses the same sum) | `src/views/Checkout.tsx`, `src/bill.ts`, `src/pin.ts` |
| Logging in, and the account | `src/account.ts` (what is known, and the made-up reader), `src/components/Door.tsx` (Google, Apple, email, code, name), `src/components/SignIn.tsx` (the two marks), `src/views/Account.tsx`, `src/components/ReaderCard.tsx` |
| The UPI apps and their logos | `src/components/UpiApps.tsx` |
| Colours of each book, room and section | `src/ink.ts` |
| Paintings and their credits | `src/scenes.ts`, `src/assets/scenes/` |
| Sections of the home page | `src/sections/` (order in `src/views/Home.tsx`) |
| The three books for less, and how much is off | `SET` in `src/site.config.ts`, `src/sections/Set.tsx` |
| When the free story opens and closes, drawn as a line | `src/sections/Hours.tsx` |
| Sizes of type, prices, buttons | the top of `src/index.css`; `Price`, `Buy` and `Way` in `src/components/Paper.tsx` |
| Footers | `src/sections/footers/` |
| A book's page, the cart, tonight's story | `src/views/` |
| Header, menu, lamp button | `src/components/Chrome.tsx` |
| Posters and their titles | `src/components/Deck.tsx`, `src/components/Lettering.tsx`, `src/faces.ts` (the title font, for Safari) |
| 3D: the scene, one book, where each stands | `src/components/Stage.tsx`, `src/components/Book.tsx`, `src/poses.ts` |
| Printed pages and covers in the 3D books | `src/textures.ts`, `src/binding.ts`, `src/matter.ts` |
| One scroll, one book; one scroll, one year | `src/turner.ts`; the years themselves in `src/sections/Years.tsx` |
| The preloader | drawn by `index.html` (its styles and two small scripts), timed by `src/opening.ts`; the 3D book takes over in `placeCover()` in `src/poses.ts`. The covers that go by are one picture, `src/assets/opening/books.webp`: a new order or another book needs a new one |
| Everything that moves with the scroll | `src/motion.ts`, `src/scrub.ts` |
| Way back, and where each page was left | `src/trail.ts` |
| Ten o'clock, Kolkata time | `src/clock.ts` |
| Light at the pointer by night | `src/lamplight.ts` |
| Sounds: which, when and how loud | `src/audio.ts`. The recordings are cut by `scripts/sounds.py` (needs numpy, ffmpeg and the originals from Freesound), which writes the two files in `src/assets/sound/` and `src/takes.ts`: don't change those by hand |
| His photograph, and the lit wall behind the lamp | `src/assets/him/`, placed by `src/sections/footers/Desk.tsx`; the wall is made by `python3 scripts/wall.py` (needs Pillow and numpy) |
| English and Bengali | `src/i18n.tsx`; words sit beside each other as `L("English", "বাংলা")` |

Left over from earlier, and no longer describing the site: `arena-prompt.md` (the brief for the first demo, about an invented author), `docs/font-options.html` and `docs/font-try-on.html` (the fonts that were considered).

## 8. Things that cost us time

**When changing code**

- **One clock moves everything:** `tick` in `src/motion.ts`. Don't start a second animation loop. Write styles through `put()`, which skips a write that changes nothing.
- **No blend modes or filters on anything that fills the window.** They made every frame late.
- **The front book loads first**, the others afterwards, a little in each frame. Words and buttons never wait for the 3D. If the 3D can't load, flat covers take its place.
- **After changing a picture in `src/assets/scenes/`,** run `python3 scripts/ink.py` (needs Pillow). The posters use the baked copies in `scenes/ink/`.
- **A new drawing on a book's page** must wait for the fonts, or it is kept in the wrong typeface.
- **Look for a class name before using it.** All styles share one file. A kept footer and the book page both used `.spread`, and for a while every book lost its right-hand page.
- **What decides a section's height must be known on the first render.** "Back" goes to its place at that moment; a section that grows a frame later pushes everything under it away.
- **On a phone the window has two heights,** with the address bar and without. `100svh` is the small one: a section of that height leaves a strip open at its foot once the bar is gone. Use `var(--win)` in the styles and `winPx()` in the code for what has to fill the screen, and never `innerHeight`, which changes in the middle of a scroll.
- **On phones and tablets the posters and the shelf lie on the page** (`Pinned` in `App.tsx`, `.pinned` in `index.css`), and the browser moves them. On a computer our own code does, so that both can be as smooth as they are. `TOUCH` in `src/stageState.ts` says which it is. Anything that moves with the page must not be moved a second time there.
- **On phones and tablets the browser turns the posters** (`NATIVE` in `src/stageState.ts`): invisible stops lie down the page (`.stop`), and `src/turner.ts` only says when they are in force (`data-stops`) and which ones a swipe can reach. Don't move the page there from a touch listener: our code and the phone's own momentum then fight. Only old devices still get the finger code, `hold()`.
- **The stops must lie in the page in the order they are met** (posters, shelf, years, foot), since both browsers count them.
- **Chrome lets go of a page only where a stop is more than a window away.** Within one window above the years it pulled a reader on to 2018. A row of small stops there (`.stop-fine`) lets the page rest anywhere. Safari doesn't need them.
- **The preloader moves only by `transform` and `opacity`,** which run on while the 3D books keep the page busy. Its class names begin with `o-`: `.leaf`, `.lines` and `.name` were taken, and one of them hid it.
- **In the preloader from right to left (`?load=2`), his name is there twice while it flies** (`fly()` in `src/opening.ts`): a dark copy inside the piece of ground that is drawn upwards, and the real one in the header beneath it. They cover each other only because both make the same way with the same easing as `--move`. Change one and the other has to follow. The pieces of ground are `<i>` elements: whatever is put into one needs `font-style: normal`, or it is slanted.
- **In Safari an easing belongs on the keyframe,** not among the options of `animate()`: there it is passed over, and the books ran out of step with the count. And a strip taller than the window is painted piece by piece, so each book of the preloader is a layer of its own, drawn below the window before it is needed.
- **The flat cover and the 3D book must look alike when one takes the other's place.** The 3D light is a little paler, by night a good deal: `.o-star b::after` lays the same light over the cover first. If the lights in `Stage.tsx` change, that has to be measured again.
- **"It looks different on my friend's screen"** may be the hour, not the device: by night the light, the line about the free story and the "Tonight" page are different on purpose. The books are not.
- **An address bar sliding away is a `resize`.** Never put the page back to a place on that event without checking that the width changed.
- **Safari and Chrome need the stops handled differently** (`APPLE` in `src/stageState.ts`). Safari remembers the stop it rests on by its number: hide an earlier one and the page jumps to another book. Chrome runs past `scroll-snap-stop: always` when the swipe is very hard, so there the far ones are hidden during a swipe.
- **Safari's canvas ignores "condensed".** It then measures and draws the titles in the wide letters. `src/faces.ts` gives the narrow ones a name of their own: use `titleFont()` for any title drawn on a canvas.
- **Give Safari real sizes.** A box that takes its width from a picture inside it came out empty (`.next-book`), and a rounded `clip-path` lost its curve because it was larger than the shape (`--arch`). Chrome forgives both.
- **A slow phone gets few frames.** What moves takes its step from `step()` in `src/motion.ts`, so that a turn lasts equally long everywhere.
- **The stops must be restored when the page comes to rest, not when the next finger lands:** that is too late for a quick flick.
- **A sound belongs to what is seen, not to the button.** A leaf says it itself as it goes (`Book.tsx`), a book in the cart as it lands. Told at the press, three quick presses made more sounds than leaves.
- **A browser holds sound back until the first press,** and then plays all it was given at once. `play()` drops what is late. The small ones (a sheet, a tick) give way to anything else in the same moment.
- **An MP3 starts a little later in Safari than in Chrome** (24 thousandths of a second). So there are 80 of silence between two recordings in the file, and 60 more of itself around whatever goes in a circle.
- **A field needs letters of 16px or more on a phone,** or an iPhone zooms the whole page in when it is tapped.
- **In a `<fieldset>`, `position: absolute` measures from below its `<legend>`,** not from the top. What stands across from the heading goes outside it (`.checkout-contact`).
- **`:hover` styles go inside `@media (hover: hover)`,** or they stick after a tap on a phone.
- **A sign under a Bengali letter must never hide behind the book:** ফুল (flower) then reads as ফল (fruit). `Deck.tsx` measures for it.
- Some installed packages are not used by the site (react-query, react-form, react-router, zod, drei). They were left on purpose and are not sent to visitors.

**When testing**

- There are no automated tests in the repository. Changes were checked with browser scripts and by looking at pictures: 1440 × 860, 1920 × 1080, 768 × 1024, 844 × 390 and 390 × 844, in both languages, by day and by night, and with reduced motion.
- For phones, test with the picture put together as a phone does it: `chromium.launch({ channel: "chromium", args: ["--use-angle=swiftshader", "--use-vulkan=swiftshader", "--enable-features=Vulkan", "--ignore-gpu-blocklist", "--enable-gpu-rasterization"] })`. The plain way shows cuts and gaps that are not there.
- Test swipes on phones with real touches (`Input.dispatchTouchEvent`, with a time on each one), hard and soft, at 390 × 664, 844 × 390 and 820 × 1180, several times over: some faults came once in ten. `window.scrollTo` shows none of them.
- **Test Safari as well.** `apt-get install webkit2gtk-driver xvfb` gives its engine on Linux; drive it through `WebKitWebDriver`. Its window goes no narrower than about 450px. Chrome's own phone view is still Chrome, and shows none of Safari's faults.
- **Add `?load=0` to the address in tests,** or the preloader is still there. While it is, scrolling and keys are held.
- To compare two versions picture by picture, let everything come to rest first (30 seconds for the shelf): until then even one version differs from itself.
- Without a graphics card the 3D is slow. Wait 10 seconds or more before a screenshot, or the book will still be on its way and seem to cover the words.
- Run anything that measures scrolling or speed by itself. Several 3D pages at once give false failures.
- To start in a given state: `localStorage["sa-lang"] = '"bn"'` for Bengali, `sessionStorage["sa-light"] = "night"` or `"day"` for the light.
- Many quick automatic visits to the live site set off Vercel's bot check, and some files come back as 403. It is not a fault in the site; test a local build instead.

## 9. Working together

We take turns, each with our own Claude. GitHub passes the work from one to the other.

1. **Start** a new session, or say **"let's go"** in one that is already open. Claude gets the latest version and tells you what changed while you were away, then waits for you to say what to do.
2. **Work.** Every finished piece is saved to GitHub on a branch. The live site doesn't change yet.
3. **Finish** by saying **"Good to go"**. Claude checks everything, updates this file, and puts it on the live site.

- "Let's go" catches up and publishes nothing. "Good to go" publishes. They are one word apart and opposite, so if it is ever unclear which you said, Claude catches up and asks.
- Say "Good to go" **before your session ends**, and before the other one starts.
- Don't both work at the same time. If it happens, nothing is lost, but the two versions have to be combined.
- `main` is the live site. Anything pushed to it is published.
- Commit with GitHub's no-reply address, not a personal one: this repository is public.
- When something in the PRD changes, change the PRD in the same commit.

What Claude does at each step is written in `CLAUDE.md`.
