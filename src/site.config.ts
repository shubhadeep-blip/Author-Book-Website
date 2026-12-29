// ─── Site config ────────────────────────────────────────────────────────────
// The author, the rooms, the books and the audio stories. Facts come from public
// pages listed in docs/PRD.md, section 19, and still need the author’s confirmation.
// The descriptions are ours, not his: replace them once he has approved a text.
import type { Bi } from "./i18n";

const COVERS = import.meta.glob("./assets/covers/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const art = (name: string) => COVERS[`./assets/covers/${name}.webp`];

/**
 * Which versions visitors see; the others are kept, and can be gone back to here.
 * The genres: 1 contents page, 2 magazine, 3 catalogue, 4 names and covers going by, as it was.
 * The footer: 1 lamp, 2 postcard, 3 last page, 4 line of the day, 5 the big name it had before.
 */
export const SHOWN = { rooms: 2, footer: 1 };

export const SITE = {
  author: { en: "Sayak Aman", bn: "সায়ক আমান" } as Bi,
  youtube: "https://www.youtube.com/@mhstation",
  /** Demo only. Lets books with a known price go in the cart, although no rights are on file yet. */
  demoSelling: true,
  signedExtra: 100,
  delivery: 60,
  freeFrom: 999,
  /** Paying the courier: what it costs, and up to how much it is offered. Never for signed copies. */
  cash: { fee: 49, upTo: 1500 },
};

// ─── Rooms ──────────────────────────────────────────────────────────────────
export type RoomId = "horror" | "thriller" | "dark-fantasy" | "romance" | "mixed" | "essays";
export interface Room { id: RoomId; name: Bi; about: Bi; bg: string; ink: string; pop: string }
export const ROOMS: Room[] = [
  { id: "horror", name: { en: "Horror", bn: "ভয়" }, about: { en: "Scary stories for late at night.", bn: "গভীর রাতের ভয়ের গল্প।" }, bg: "#5A0F1B", ink: "#FFE2D2", pop: "#FF9A7A" },
  { id: "thriller", name: { en: "Thriller", bn: "রহস্য" }, about: { en: "Crimes, secrets and strange deaths.", bn: "অপরাধ, গোপন কথা আর অদ্ভুত মৃত্যু।" }, bg: "#0E4A63", ink: "#DDF3FA", pop: "#8FE0F5" },
  { id: "dark-fantasy", name: { en: "Dark fantasy", bn: "অন্ধকার রূপকথা" }, about: { en: "Old gods, other worlds, empty cities.", bn: "আদিম দেবতা, অন্য জগৎ, ফাঁকা শহর।" }, bg: "#3D2B85", ink: "#E9E3FF", pop: "#C9B8FF" },
  { id: "essays", name: { en: "Essays", bn: "নিজের কথা" }, about: { en: "True stories and opinions from his own life.", bn: "নিজের জীবনের কথা আর মতামত।" }, bg: "#CFE0DA", ink: "#14322C", pop: "#9C2F1B" },
  { id: "romance", name: { en: "Romance", bn: "প্রেম" }, about: { en: "Love, lost love, and love left unsaid.", bn: "প্রেম, হারানো প্রেম, আর না বলা প্রেম।" }, bg: "#EFC6BC", ink: "#3F0A18", pop: "#8E0F2A" },
  { id: "mixed", name: { en: "Mixed stories", bn: "নানা স্বাদ" }, about: { en: "A little of everything in one book.", bn: "এক বইয়ে সব রকমের গল্প।" }, bg: "#DDB65A", ink: "#221700", pop: "#6E1408" },
];
export const roomById = (id: RoomId) => ROOMS.find((r) => r.id === id)!;

// ─── Books ──────────────────────────────────────────────────────────────────
export type Form = "novel" | "stories" | "essays";
export const FORMS: Record<Form, Bi> = {
  novel: { en: "Novel", bn: "উপন্যাস" },
  stories: { en: "Stories", bn: "গল্প সংকলন" },
  essays: { en: "Essays", bn: "গদ্য" },
};
type Right = "yes" | "no" | "unknown";

export interface Book {
  slug: string;
  title: Bi; // en is the Latin spelling
  alsoSpelled: string[]; // for search
  room: RoomId;
  form: Form;
  year: number;
  pages: number;
  publisher: Bi;
  isbn?: string;
  binding: "hardcover" | "paperback";
  hook: Bi;
  synopsis: Bi;
  contentNote?: Bi;

  selling: "direct" | "partner";
  listPrice?: number; // rupees; no value, no price shown
  partner?: { name: string; url: string };
  rights: Record<"print" | "ebook" | "audio" | "sample" | "cover", Right>;

  cover: { front: string; spine?: string };
  cloth: string; // spine and back, taken from the cover
  foil: string; // lettering on them
  // the book's poster, after its cover: ground, text (at least 7:1 on it) and the big lettering
  bg: string;
  ink: string;
  pop: string;
}

const BIVA: Bi = { en: "Biva Publication", bn: "বিভা পাবলিকেশন" };
const PATRA: Bi = { en: "Patra Bharati", bn: "পত্রভারতী" };
const DEEP: Bi = { en: "Deep Prakashan", bn: "দীপ প্রকাশন" };
const boighar = (path: string) => ({ name: "Boighar", url: `https://boighar.in/product/${path}/` });

type Draft = Omit<Book, "cover" | "rights" | "selling">;
const book = (d: Draft, spine = false): Book => ({
  ...d,
  selling: "partner", // until permission is on file
  rights: { print: "unknown", ebook: "unknown", audio: "unknown", sample: "unknown", cover: "unknown" },
  cover: { front: art(d.slug), spine: spine ? art(`${d.slug}-spine`) : undefined },
});

export const BOOKS: Book[] = [
  book({
    slug: "noyti-raktakto-rabibar", title: { en: "Noyti Raktakto Rabibar", bn: "নয়টি রক্তাক্ত রবিবার" },
    alsoSpelled: ["Noyti Roktakto Robibar", "Nine Bloody Sundays"],
    room: "horror", form: "stories", year: 2020, pages: 238, publisher: BIVA, isbn: "9788194632337", binding: "paperback", listPrice: 222,
    partner: boighar("noyti-roktakto-robibar-sayak-aman"),
    hook: { en: "Nine stories you may have heard with the lights off.", bn: "নয়টা গল্প। হয়তো আলো নিভিয়ে শুনেছেন।" },
    synopsis: {
      en: "Eight stories first heard on Sunday Suspense, and one fantasy novella. An empty highway after dark, a well that draws people closer, a wind chime, and a tune you would rather not recognise.",
      bn: "সানডে সাসপেন্সে শোনা আটটি গল্প, সঙ্গে একটি ফ্যান্টাসি নভেলা। রাতের ফাঁকা হাইওয়ে, একটা কুয়ো যা মানুষকে কাছে টানে, উইন্ডচাইমের শব্দ, আর এমন একটা সুর যা চেনা না হলেই ভালো ছিল।",
    },
    cloth: "#5A1015", foil: "#F4DAD2", bg: "#A51318", ink: "#FFF3EE", pop: "#FFF3EE",
  }),
  book({
    slug: "kuashar-phool", title: { en: "Kuashar Phool", bn: "কুয়াশার ফুল" },
    alsoSpelled: ["Kuashar Ful", "Kuyashar Phul", "Flower of the Fog"],
    room: "horror", form: "novel", year: 2023, pages: 210, publisher: PATRA, isbn: "9789395635172", binding: "hardcover", listPrice: 325,
    partner: boighar("kuashar-ful-sayak-aman"),
    hook: { en: "Sixteen newborns in ten years. One woman everyone suspects.", bn: "দশ বছরে ষোলোটি সদ্যোজাত। সবার সন্দেহ একজনকেই।" },
    synopsis: {
      en: "Sixteen babies have vanished from a village in ten years, and people have settled on whom to blame: a woman whose family line runs back to a witch. Sayan feels he knows Mouli from somewhere, and that he could lose himself in her. But what is she keeping from him? And what did a witch confess, five hundred years ago, before she burned? A horror romance.",
      bn: "দশ বছরে একটা গ্রাম থেকে হারিয়ে গেছে ষোলোটি শিশু। সবাই ঠিক করে ফেলেছে দোষটা কার: এমন এক মহিলার, যাঁর বংশে একদিন এক ডাইনি ছিল। সায়নের মনে হয় মৌলিকে সে আগে থেকেই চেনে। কিন্তু মৌলি তার কাছে কী লুকোচ্ছে? আর পাঁচশো বছর আগে, পুড়ে মরার আগে, সেই ডাইনি কী স্বীকার করে গিয়েছিল? একটি হরর রোম্যান্স।",
    },
    contentNote: { en: "Contains: harm to children, killings.", bn: "আছে: শিশুদের ক্ষতি, খুন।" },
    cloth: "#2F3034", foil: "#DDB65C", bg: "#4F40A5", ink: "#FFF0C9", pop: "#FFCB57",
  }),
  book({
    slug: "midnight-horror", title: { en: "Midnight Horror", bn: "মিডনাইট হরর অখণ্ড" },
    alsoSpelled: ["Midnight Horror Akhanda"],
    room: "horror", form: "stories", year: 2024, pages: 350, publisher: DEEP, isbn: "9788119068579", binding: "hardcover",
    hook: { en: "Twenty-four stories. Thirteen are his, eleven he translated.", bn: "চব্বিশটা গল্প। তেরোটা মৌলিক, এগারোটা অনুবাদ।" },
    synopsis: {
      en: "Some are tender, some are frightening, some drift into fantasy. A few never decide which they are, and those are the ones to watch.",
      bn: "কোনোটা নরম, কোনোটা ভয়ের, কোনোটা ফ্যান্টাসির দিকে হাঁটে। কয়েকটা নিজেরাই ঠিক করে উঠতে পারেনি। সাবধান থাকবেন সেগুলো থেকেই।",
    },
    cloth: "#0F3237", foil: "#F5DE9A", bg: "#085C47", ink: "#FFF3C4", pop: "#FFE14D",
  }),
  book({
    slug: "hawar-raat", title: { en: "Hawar Raat", bn: "হাওয়ার রাত" },
    alsoSpelled: ["Haoar Rat", "Hawaar Raat", "Night of Wind"],
    room: "horror", form: "novel", year: 2025, pages: 215, publisher: DEEP, isbn: "9788119068609", binding: "hardcover", listPrice: 275,
    partner: boighar("hawar-raat-sayak-aman"),
    hook: { en: "He came down from the mountain. Something came with him.", bn: "পাহাড় থেকে উদিত ফিরেছে। একা ফেরেনি।" },
    synopsis: {
      en: "Udit takes an odd job that means trekking up a remote mountain in North Sikkim. After he returns, strange things begin to happen, one after another. What is buried in the abandoned hut at Yosam? And what nightmare is stalking the small, tidy home he shares with Ivana? A horror novel.",
      bn: "একটা অদ্ভুত কাজ নিয়ে উত্তর সিকিমের এক দুর্গম পাহাড়ে যায় উদিত। ফিরে আসার পর থেকেই একের পর এক অস্বাভাবিক ঘটনা। ইয়োসামের পরিত্যক্ত কুটিরে কী চাপা পড়ে আছে? ইভানার সঙ্গে তার গোছানো ছোট্ট সংসারের পিছু নিয়েছে কোন দুঃস্বপ্ন? একটি হরর উপন্যাস।",
    },
    cloth: "#0A1330", foil: "#CBE3F4", bg: "#1643AE", ink: "#D6EEFF", pop: "#BFE6FF",
  }, true),
  book({
    slug: "tar-chokher-taray", title: { en: "Tar Chokher Taray", bn: "তার চোখের তারায়" },
    alsoSpelled: ["Taar Chokher Taray", "Tar Chokher Tarai"],
    room: "thriller", form: "novel", year: 2018, pages: 320, publisher: BIVA, isbn: "9789386548269", binding: "paperback",
    hook: { en: "Four decades, four deaths, one crumbling house.", bn: "চার দশক, চারটে মৃত্যু, একটা ভাঙা জমিদারবাড়ি।" },
    synopsis: {
      en: "A family curse, a figure in the fog, a grave two hundred years old, and a little girl’s diary that keeps returning to the same dream. Were the deaths suicides, or did someone arrange them?",
      bn: "বংশের অভিশাপ, কুয়াশায় ঢাকা এক ছায়ামূর্তি, দুশো বছরের পুরনো সমাধি, আর একটা ছোট মেয়ের ডায়েরি, যেখানে একই স্বপ্ন ফিরে ফিরে আসে। মৃত্যুগুলো আত্মহত্যা, নাকি কারও সাজানো?",
    },
    contentNote: { en: "Contains: suicide.", bn: "আছে: আত্মহত্যা।" },
    cloth: "#175A78", foil: "#EAF7FC", bg: "#075A81", ink: "#F3FBFF", pop: "#FFFFFF",
  }),
  book({
    slug: "jonakir-rong", title: { en: "Jonakir Rong", bn: "জোনাকির রং" },
    alsoSpelled: ["Jonakir Rang", "Colour of Fireflies"],
    room: "thriller", form: "novel", year: 2022, pages: 272, publisher: BIVA, isbn: "9789390890552", binding: "paperback",
    hook: { en: "He is paid to invent someone’s past, and to make them believe it.", bn: "একজনের অতীত বানাতে হবে। শর্ত একটাই, সে যেন বিশ্বাস করে।" },
    synopsis: {
      en: "Shatarup Ghosh, a writer and storyteller, gets an odd offer: good money to tell stories to an audience of one. Then there is the ruined temple in a North Bengal forest, and the Mayan god carved in it, who has no business being there.",
      bn: "গল্প লিখে আর শুনিয়ে দিন চলে শতরূপ ঘোষের। একদিন মোটা টাকার প্রস্তাব আসে: গল্প শোনাতে হবে, শ্রোতা মাত্র একজন। আর উত্তরবঙ্গের জঙ্গলে এক ভাঙা মন্দিরে খোদাই করা আছে মায়া সভ্যতার এক দেবতা, যার সেখানে থাকার কথাই নয়।",
    },
    contentNote: { en: "Contains: references to suicide.", bn: "আছে: আত্মহত্যার উল্লেখ।" },
    cloth: "#12302B", foil: "#EDE59A", bg: "#0D5A66", ink: "#FBF6C4", pop: "#F5E94E",
  }),
  book({
    slug: "ghumatechhe", title: { en: "Ghumatechhe Koyekti Porichito Lok", bn: "ঘুমাতেছে কয়েকটি পরিচিত লোক" },
    alsoSpelled: ["Ghumateche Koyekti Parichito Lok"],
    room: "thriller", form: "stories", year: 2025, pages: 230, publisher: DEEP, isbn: "9789349189928", binding: "hardcover",
    hook: { en: "Four long stories and a novella. None of them keeps to one mood.", bn: "চারটে বড় গল্প, একটা উপন্যাসিকা। কোনোটাই এক মেজাজে থাকে না।" },
    synopsis: {
      en: "Comedy, psychological thriller, political satire, fear and grief. It includes Jege Theko Ma, which many people know from Goppo Mir-er Thek, and a story about Jharanath Tantrik.",
      bn: "হাসি, মনস্তাত্ত্বিক থ্রিলার, রাজনৈতিক ব্যঙ্গ, ভয় আর মনখারাপ। এখানেই আছে ‘জেগে থেকো মা’, যেটা অনেকে গপ্পো মীরের ঠেকে শুনেছেন, আর ঝাড়ানাথ তান্ত্রিকের একটি গল্প।",
    },
    cloth: "#EFDFCC", foil: "#1C3D45", bg: "#F6DEC4", ink: "#17353C", pop: "#C93F16",
  }),
  book({
    slug: "arin", title: { en: "Arin O Adim Debotar Utthan", bn: "আরিন ও আদিম দেবতার উত্থান" },
    alsoSpelled: ["Aarin O Adim Debatar Uthan"],
    room: "dark-fantasy", form: "novel", year: 2019, pages: 352, publisher: BIVA, isbn: "9789386548498", binding: "paperback",
    hook: { en: "A princess from a brown world arrives in ours. A war follows her.", bn: "খয়েরি জগতের রাজকন্যা এল মানুষের পৃথিবীতে। পিছনে এল যুদ্ধ।" },
    synopsis: {
      en: "A string of murders in Kolkata has one thing in common: a giant snake that died out long ago. The trail runs through cave paintings in Argentina and seals from Harappa to the nine worlds of Norse myth, and to Arin, who may be able to set them right.",
      bn: "কলকাতায় একের পর এক খুন, যোগসূত্র একটাই: বহু যুগ আগে লুপ্ত এক অতিকায় সাপ। আর্জেন্টিনার গুহাচিত্র, হরপ্পার সিলমোহর আর নর্স পুরাণের নয় জগৎ পেরিয়ে সূত্র পৌঁছয় আরিনের কাছে।",
    },
    contentNote: { en: "Contains: killings.", bn: "আছে: খুন।" },
    cloth: "#3A130A", foil: "#F7B45E", bg: "#8D2905", ink: "#FFE7CB", pop: "#FFB04A",
  }),
  book({
    slug: "kaktarua", title: { en: "Kaktarua", bn: "কাকতাড়ুয়া" },
    alsoSpelled: ["Kakatarua", "Kaktaruya", "Kaktadua", "Scarecrow"],
    room: "dark-fantasy", form: "novel", year: 2024, pages: 232, publisher: PATRA, isbn: "9789395635974", binding: "hardcover", listPrice: 325,
    partner: boighar("kaktarua-sayak-aman"),
    hook: { en: "A red scooter, an empty city, and a scarecrow holding white flowers.", bn: "লাল স্কুটি, ফাঁকা শহর, আর সাদা ফুল হাতে এক কাকতাড়ুয়া।" },
    synopsis: {
      en: "After midnight in Kolkata, two identical girls dance at an empty crossing, and someone draws cartoons on the city’s clean face. Far away, a young woman is killed on the night of a festival nobody remembers. A romantic fantasy novel.",
      bn: "মাঝরাতের কলকাতায় ফাঁকা মোড়ে নাচে অবিকল এক দেখতে দুই কিশোরী। কারা যেন শহরের গায়ে ব্যঙ্গচিত্র এঁকে যায়। অনেক দূরের গ্রামে, ভুলে যাওয়া এক উৎসবের রাতে, খুন হয় একটি মেয়ে। রোম্যান্টিক ফ্যান্টাসি উপন্যাস।",
    },
    contentNote: { en: "Contains: a killing, self-harm.", bn: "আছে: খুন, নিজেকে আঘাত করা।" },
    cloth: "#3F1517", foil: "#F6EADF", bg: "#6B1A2A", ink: "#FCEFE4", pop: "#FFFFFF",
  }),
  book({
    slug: "ghumghat", title: { en: "Ghumghat", bn: "ঘুমঘাট" },
    alsoSpelled: ["Ghum Ghat", "Ghoomghat"],
    room: "dark-fantasy", form: "novel", year: 2026, pages: 304, publisher: PATRA, isbn: "9789347601651", binding: "hardcover", listPrice: 415,
    partner: boighar("ghumghat-sayak-aman"),
    hook: { en: "When there is nowhere left to go, go there.", bn: "আর কোথাও যাওয়ার না থাকলে, ওখানে যেয়ো।" },
    synopsis: {
      en: "As children, Jhil and Bodhisattwa made a pact. If life ever beat them completely, they would drop everything and run away to Ghumghat. Now two runaway friends and one very ugly cat are searching the hills and forests for a place that may exist only in a story, where everything is supposed to turn out all right.",
      bn: "ছোটবেলায় ঝিল আর বোধিসত্ত্ব একটা চুক্তি করেছিল: জীবন যদি কোনোদিন পুরোপুরি হারিয়ে দেয়, সব ফেলে ওরা ঘুমঘাটে চলে যাবে। এখন দুই ঘরপালানো বন্ধু আর একটা ভীষণ বিশ্রী দেখতে বিড়াল পাহাড়-জঙ্গলে এমন একটা জায়গা খুঁজছে, যা হয়তো শুধু গল্পেই আছে। সেখানে নাকি সব ঠিক হয়ে যায়।",
    },
    cloth: "#26443E", foil: "#F1E0BC", bg: "#24593E", ink: "#FBEFD0", pop: "#FBEFD0",
  }),
  book({
    slug: "bhasanbari", title: { en: "Bhasanbari", bn: "ভাসানবাড়ি" },
    alsoSpelled: ["Vasanbari", "Bhashanbari", "Bhasan Bari"],
    room: "romance", form: "novel", year: 2020, pages: 224, publisher: BIVA, binding: "paperback",
    hook: { en: "Two hundred years ago an astronomer built a house where a pond used to be.", bn: "দুশো বছর আগে এক জ্যোতির্বিজ্ঞানী বাড়ি বানিয়েছিলেন, যেখানে আগে ছিল একটা পুকুর।" },
    synopsis: {
      en: "The village once gave its idols to that pond. Some say its spirit moved into the house, and that the house carries people away the same way. From its roof you can see an unfamiliar sky. And at fixed intervals, like Halley’s comet, someone comes back. Who? And does this house obey time at all?",
      bn: "গ্রামের সব প্রতিমা একদিন ওই পুকুরেই ভাসান হত। লোকে বলে, পুকুরের আত্মা এখন বাড়িটার ভিতরে থাকে, আর বাড়িটাও মানুষকে তেমনই ভাসিয়ে নিয়ে যায়। ছাদ থেকে দেখা যায় অচেনা আকাশ। আর হ্যালির ধূমকেতুর মতো, নির্দিষ্ট সময় পরপর কেউ একজন ফিরে আসে। কে সে? এ বাড়ি কি আদৌ সময়ের নিয়ম মানে?",
    },
    cloth: "#12294A", foil: "#A9DCF2", bg: "#17567F", ink: "#FFF2D2", pop: "#FFDF94",
  }),
  book({
    slug: "bhalobesechhilo-jara", title: { en: "Bhalobesechhilo Jara", bn: "ভালোবেসেছিল যারা" },
    alsoSpelled: ["Valobesechilo Jara", "Those Who Loved"],
    room: "romance", form: "stories", year: 2023, pages: 256, publisher: BIVA, isbn: "9789390890835", binding: "paperback", listPrice: 244,
    partner: boighar("bhalobesechhilo-jara-sayak-aman"),
    hook: { en: "For anyone who once loved someone and didn’t say so.", bn: "যাঁরা কোনোদিন কাউকে ভালোবেসেছিলেন, কিন্তু বলেননি।" },
    synopsis: {
      en: "Ask someone to imagine a butterfly, then to colour it in. The colour they pick is supposed to tell you what you are to them. Stories of love, and of the small games people play to avoid the word.",
      bn: "কাউকে একটা প্রজাপতি ভাবতে বলুন, তারপর রং করতে। সে যে রং বাছবে, তাতেই নাকি বোঝা যায় আপনি তার কে। ভালোবাসার গল্প, আর শব্দটা মুখে না আনার যত খেলা।",
    },
    cloth: "#A31C25", foil: "#FFF4EE", bg: "#F9C3BC", ink: "#4A0712", pop: "#C4122A",
  }),
  book({
    slug: "taldighite-bhasiye-debo", title: { en: "Taldighite Bhasiye Debo", bn: "তালদিঘিতে ভাসিয়ে দেব" },
    alsoSpelled: ["Taldighite Vasiye Debo"],
    room: "romance", form: "novel", year: 2024, pages: 231, publisher: PATRA, isbn: "9789395635905", binding: "hardcover", listPrice: 355,
    partner: boighar("taldighite-bhasiye-debo-sayak-aman"),
    hook: { en: "Two school years and four friends have vanished from her memory.", bn: "স্কুলজীবনের দুটো বছর আর চারজন বন্ধু, স্মৃতি থেকে উধাও।" },
    synopsis: {
      en: "Agamani is thirty and running on a treadmill when she notices the gap. All that’s left is one yellowed photograph: five teenagers in school uniform. A fairy tale wrapped in a mystery.",
      bn: "ট্রেডমিলে দৌড়তে দৌড়তে বছর তিরিশের আগমনী টের পায় ফাঁকটা। পড়ে আছে শুধু হলদে হয়ে যাওয়া একটা ছবি, স্কুলড্রেস পরা পাঁচজন। রহস্যে মোড়া এক রূপকথা।",
    },
    cloth: "#20387A", foil: "#FBF1DC", bg: "#2245C0", ink: "#FFF3DA", pop: "#FFFFFF",
  }),
  book({
    slug: "andhare-joler-kolahol", title: { en: "Andhare Joler Kolahol", bn: "আঁধারে জলের কোলাহল" },
    alsoSpelled: ["Aadhare Jaler Kolahal"],
    room: "mixed", form: "stories", year: 2020, pages: 319, publisher: BIVA, isbn: "9788194632344", binding: "paperback",
    hook: { en: "Written between eighteen and twenty-eight, when he was fed up with ghosts.", bn: "আঠেরো থেকে আঠাশের মধ্যে লেখা, ভূতের গল্পে বিরক্ত হয়ে।" },
    synopsis: {
      en: "Unpublished stories from ten years of his life. A young woman looks for work in Kolkata, a science fiction writer hides from his wife’s opinions, and a very short footballer never misses a set piece. Some of them end in the dark anyway.",
      bn: "দশ বছরের অপ্রকাশিত গল্প। কলকাতার রাস্তায় চাকরি খুঁজছে এক তরুণী, স্ত্রীর কথায় জেরবার এক কল্পবিজ্ঞান লেখক, বেঁটেখাটো এক ফুটবলার যার সেট পিস কখনও ফসকায় না। কয়েকটা গল্প তবু অন্ধকারেই শেষ হয়।",
    },
    cloth: "#3B2D2E", foil: "#F0E4DF", bg: "#5A3F42", ink: "#FBEAE4", pop: "#FFFFFF",
  }),
  book({
    slug: "mrito-pechader-gaan", title: { en: "Mrito Pechader Gaan", bn: "মৃত পেঁচাদের গান" },
    alsoSpelled: ["Mrita Penchader Gan", "Song of the Dead Owls"],
    room: "mixed", form: "stories", year: 2023, pages: 256, publisher: DEEP, binding: "hardcover", listPrice: 325,
    partner: boighar("mrito-pechader-gaan-sayak-aman"),
    hook: { en: "A buried curse, a stray prince, and a love with no one at the end of it.", bn: "চাপা পড়া অভিশাপ, পথভোলা রাজপুত্র, আর এমন ভালোবাসা যার ওপারে কেউ নেই।" },
    synopsis: {
      en: "Stories that move from an old temple to Kapilavastu to a sleepless night at home. Best read in the hour before it gets light.",
      bn: "প্রাচীন মন্দির থেকে কপিলাবস্তু, সেখান থেকে ঘুম না আসা একটা রাত। ভোরের আলো ফোটার ঠিক আগে পড়ার মতো গল্প।",
    },
    cloth: "#A60F2D", foil: "#FBEFD6", bg: "#A10942", ink: "#FFF1D6", pop: "#FFF1D6",
  }),
  book({
    slug: "sera-45", title: { en: "Sera 45", bn: "সেরা ৪৫" },
    alsoSpelled: ["Sera Poytallish", "Best 45"],
    room: "mixed", form: "stories", year: 2024, pages: 526, publisher: DEEP, isbn: "9788119068715", binding: "hardcover", listPrice: 550,
    partner: boighar("sera-45-sayak-aman"),
    hook: { en: "Forty-five stories in one very thick book.", bn: "এক মলাটে পঁয়তাল্লিশটা গল্প। বেশ মোটা।" },
    synopsis: {
      en: "Horror, romance, thrillers and comedy. If you want to know everything he can do, start here and take your time.",
      bn: "হরর, প্রেম, থ্রিলার, হাসির গল্প। উনি কী কী লিখতে পারেন জানতে হলে এখান থেকেই শুরু করুন। তাড়া নেই।",
    },
    cloth: "#171717", foil: "#E9C543", bg: "#17150F", ink: "#F6E7B8", pop: "#F2C53D",
  }),
  book({
    slug: "sayaknama", title: { en: "Sayaknama", bn: "সায়কনামা" },
    alsoSpelled: ["Sayak Nama", "Sayoknama"],
    room: "essays", form: "essays", year: 2026, pages: 176, publisher: PATRA, isbn: "9789347601057", binding: "hardcover", listPrice: 275,
    partner: boighar("sayaknama-sayak-aman"),
    hook: { en: "Eight years of saying it out loud.", bn: "আট বছর ধরে মুখের উপর বলা কথা।" },
    synopsis: {
      en: "Gossip, memory, anger, jokes and stray thoughts, chosen from what Sayak Aman has posted on Facebook since 2018. It isn’t a tidy autobiography or a set of essays on a theme. It is one person at different moments: funny, uncomfortable, tender, and never shy.",
      bn: "কেচ্ছা, স্মৃতি, রাগ, ঠাট্টা আর এলোমেলো ভাবনা, ২০১৮ থেকে ফেসবুকে যা লিখেছেন সেখান থেকে বেছে নেওয়া। গোছানো আত্মজীবনী নয়, এক বিষয়ের প্রবন্ধও নয়। একই মানুষ, নানা সময়ে: কখনও মজার, কখনও অস্বস্তিকর, কখনও নরম, লজ্জা পান না কখনওই।",
    },
    cloth: "#87505A", foil: "#F9EFB4", bg: "#813850", ink: "#FFF0E2", pop: "#FFE48C",
  }),
];

export const bookBySlug = (slug: string): Book => BOOKS.find((b) => b.slug === slug) ?? BOOKS[0];
/** Every spelling a reader might type for a book. */
export const spellings = (b: Book) => [b.title.bn, b.title.en, ...b.alsoSpelled];

// ─── One order for the whole site ───────────────────────────────────────────
/** The books as they stand, room by room. The shelf, the opening and the menus all read this one list. */
export const SHELF = [
  "noyti-raktakto-rabibar", "hawar-raat", "midnight-horror", "kuashar-phool",
  "tar-chokher-taray", "jonakir-rong", "ghumatechhe",
  "arin", "kaktarua", "ghumghat",
  "sayaknama",
  "taldighite-bhasiye-debo", "bhalobesechhilo-jara", "bhasanbari",
  "andhare-joler-kolahol", "mrito-pechader-gaan", "sera-45",
];
export const inRoom = (id: RoomId) => SHELF.map(bookBySlug).filter((b) => b.room === id);

/** Four neighbours from that list turn past before the shelf: the same for everybody, at every hour. The last joins the shelf.
    The preloader ends on the cover of the first (`.o-star` in `index.html`). */
const opening = SHELF.indexOf("ghumghat");
export const FEATURED = SHELF.slice(opening, opening + 4);

// ─── Arranging the shelf ────────────────────────────────────────────────────
export type Arrange = "room" | "newest" | "length";
export function arranged(kind: Arrange): string[] {
  if (kind === "room") return SHELF;
  return SHELF.map(bookBySlug).sort((a, b) => (kind === "newest" ? b.year - a.year : a.pages - b.pages)).map((b) => b.slug);
}
/** The group a book stands in on the shelf. */
export function groupOf(b: Book, kind: Arrange): { id: string; name: Bi } {
  if (kind === "room") return { id: b.room, name: roomById(b.room).name };
  if (kind === "newest") return { id: String(b.year), name: { en: String(b.year), bn: String(b.year) } };
  return b.pages < 250 ? { id: "s", name: { en: "Under 250 pages", bn: "250 পাতার কম" } }
    : b.pages < 325 ? { id: "m", name: { en: "250 to 325 pages", bn: "250 থেকে 325 পাতা" } }
    : { id: "l", name: { en: "Longer", bn: "আরও বড়" } };
}

// ─── Selling ────────────────────────────────────────────────────────────────
export type Format = "print" | "signed";
export const canSell = (b: Book) => !!b.listPrice && (SITE.demoSelling || (b.selling === "direct" && b.rights.print === "yes"));
export const priceFor = (b: Book, f: Format) => (b.listPrice ?? 0) + (f === "signed" ? SITE.signedExtra : 0);

/** Buying the whole set takes `off` from the price of one copy of each, and boxes them in the cart. */
export const SET = {
  name: { en: "The horror set", bn: "ভয়ের সেট" } as Bi,
  slugs: ["hawar-raat", "noyti-raktakto-rabibar", "kuashar-phool"],
  off: 0.1,
  cloth: "#241216",
};

// ─── Heard it? Now read it. ─────────────────────────────────────────────────
export interface Story {
  id: string;
  title: Bi;
  alsoSpelled: string[];
  show: Bi;
  plays: Bi;
  book: string | null; // null: nobody has confirmed which book it is in
  line?: Bi;
}
const SUSPENSE: Bi = { en: "Sunday Suspense", bn: "সানডে সাসপেন্স" };
const THEK: Bi = { en: "Goppo Mir-er Thek", bn: "গপ্পো মীরের ঠেক" };
export const STORIES: Story[] = [
  {
    id: "kuashar-phool", title: { en: "Kuashar Phool", bn: "কুয়াশার ফুল" }, alsoSpelled: ["Kuashar Ful", "Kuyashar Phul"], show: THEK,
    plays: { en: "2.2M plays", bn: "22 লক্ষ বার শোনা" }, book: "kuashar-phool",
    line: { en: "It’s a whole novel. The audio runs for 7 h 18 min, in two parts.", bn: "এটা আস্ত একটা উপন্যাস। অডিও দুই পর্বে 7 ঘণ্টা 18 মিনিট।" },
  },
  {
    id: "sur", title: { en: "Sur", bn: "সুর" }, alsoSpelled: ["Soor", "Shur"], show: SUSPENSE,
    plays: { en: "2.7M plays", bn: "27 লক্ষ বার শোনা" }, book: "noyti-raktakto-rabibar",
    line: { en: "It’s one of the nine stories in this book.", bn: "এই বইয়ের নয়টি গল্পের একটি।" },
  },
  {
    id: "kuyo", title: { en: "Kuyo", bn: "কুয়ো" }, alsoSpelled: ["Kua", "Kuo", "The Well"], show: SUSPENSE,
    plays: { en: "1.5M plays", bn: "15 লক্ষ বার শোনা" }, book: "noyti-raktakto-rabibar",
    line: { en: "It’s one of the nine stories in this book.", bn: "এই বইয়ের নয়টি গল্পের একটি।" },
  },
  {
    id: "jege-theko-ma", title: { en: "Jege Theko Ma", bn: "জেগে থেকো মা" }, alsoSpelled: ["Jege Theko Maa"], show: THEK,
    plays: { en: "819K plays", bn: "8 লক্ষ বার শোনা" }, book: "ghumatechhe",
    line: { en: "It’s one of the five stories in this book.", bn: "এই বইয়ের পাঁচটি গল্পের একটি।" },
  },
  {
    id: "sheesh", title: { en: "Sheesh", bn: "শিষ" }, alsoSpelled: ["Shish", "Whistle"], show: SUSPENSE,
    plays: { en: "2.7M plays", bn: "27 লক্ষ বার শোনা" }, book: null,
  },
];

// ─── The physical book ──────────────────────────────────────────────────────
/** Board thickness in scene units, from the shortest book (176 pages) to the longest (526). */
export const thickness = (b: Book) => 1.0 + ((b.pages - 176) / (526 - 176)) * 1.1;
/** How heavy a book is in the hand, 0 to 1: the boards weigh something too. It is heard when one is put down. */
export const heft = (b: Book) => Math.min(1, ((b.pages - 176) / (526 - 176)) * 0.8 + (b.binding === "hardcover" ? 0.2 : 0));
