// ─── PIN codes ──────────────────────────────────────────────────────────────
// The first two figures of an Indian PIN code say which state it is in, the first three which
// sorting district. Enough to fill in most addresses, and whatever is filled in can be changed.
import type { Bi } from "./i18n";

const S = (en: string, bn: string): Bi => ({ en, bn });
const WB = S("West Bengal", "পশ্চিমবঙ্গ"), UP = S("Uttar Pradesh", "উত্তরপ্রদেশ"), UK = S("Uttarakhand", "উত্তরাখণ্ড"), JH = S("Jharkhand", "ঝাড়খণ্ড"), BR = S("Bihar", "বিহার"),
  MH = S("Maharashtra", "মহারাষ্ট্র"), GJ = S("Gujarat", "গুজরাট"), RJ = S("Rajasthan", "রাজস্থান"), TN = S("Tamil Nadu", "তামিলনাড়ু"), KA = S("Karnataka", "কর্ণাটক"),
  KL = S("Kerala", "কেরল"), AP = S("Andhra Pradesh", "অন্ধ্রপ্রদেশ"), OD = S("Odisha", "ওড়িশা"), MP = S("Madhya Pradesh", "মধ্যপ্রদেশ"), PB = S("Punjab", "পাঞ্জাব"), HR = S("Haryana", "হরিয়ানা"), JK = S("Jammu and Kashmir", "জম্মু ও কাশ্মীর");

/** By the longest beginning that is listed. */
const STATES: Record<string, Bi> = {
  11: S("Delhi", "দিল্লি"), 12: HR, 13: HR, 14: PB, 15: PB, 160: S("Chandigarh", "চণ্ডীগড়"), 17: S("Himachal Pradesh", "হিমাচল প্রদেশ"), 18: JK, 19: JK, 194: S("Ladakh", "লাদাখ"),
  20: UP, 21: UP, 22: UP, 23: UP, 24: UP, 25: UP, 26: UP, 27: UP, 28: UP, 246: UK, 248: UK, 249: UK, 263: UK, 30: RJ, 31: RJ, 32: RJ, 33: RJ, 34: RJ, 36: GJ, 37: GJ, 38: GJ, 39: GJ,
  40: MH, 41: MH, 42: MH, 43: MH, 44: MH, 403: S("Goa", "গোয়া"), 45: MP, 46: MP, 47: MP, 48: MP, 49: S("Chhattisgarh", "ছত্তিশগড়"), 50: S("Telangana", "তেলেঙ্গানা"), 51: AP, 52: AP, 53: AP,
  56: KA, 57: KA, 58: KA, 59: KA, 60: TN, 61: TN, 62: TN, 63: TN, 64: TN, 67: KL, 68: KL, 69: KL, 70: WB, 71: WB, 72: WB, 73: WB, 74: WB, 737: S("Sikkim", "সিকিম"), 744: S("Andaman and Nicobar Islands", "আন্দামান ও নিকোবর"),
  75: OD, 76: OD, 77: OD, 78: S("Assam", "আসাম"), 790: S("Arunachal Pradesh", "অরুণাচল প্রদেশ"), 791: S("Arunachal Pradesh", "অরুণাচল প্রদেশ"), 792: S("Arunachal Pradesh", "অরুণাচল প্রদেশ"), 793: S("Meghalaya", "মেঘালয়"), 794: S("Meghalaya", "মেঘালয়"),
  795: S("Manipur", "মণিপুর"), 796: S("Mizoram", "মিজোরাম"), 797: S("Nagaland", "নাগাল্যান্ড"), 798: S("Nagaland", "নাগাল্যান্ড"), 799: S("Tripura", "ত্রিপুরা"), 80: BR, 81: BR, 814: JH, 815: JH, 816: JH, 82: JH, 821: BR, 823: BR, 824: BR, 83: JH, 84: BR, 85: BR,
};
/** Only where a district is as good as one city. */
const CITIES: Record<string, Bi> = {
  110: S("New Delhi", "নয়াদিল্লি"), 122: S("Gurugram", "গুরুগ্রাম"), 160: S("Chandigarh", "চণ্ডীগড়"), 226: S("Lucknow", "লখনউ"), 302: S("Jaipur", "জয়পুর"), 380: S("Ahmedabad", "আমেদাবাদ"), 395: S("Surat", "সুরাট"), 400: S("Mumbai", "মুম্বই"), 411: S("Pune", "পুনে"),
  440: S("Nagpur", "নাগপুর"), 452: S("Indore", "ইন্দোর"), 462: S("Bhopal", "ভোপাল"), 500: S("Hyderabad", "হায়দরাবাদ"), 560: S("Bengaluru", "বেঙ্গালুরু"), 600: S("Chennai", "চেন্নাই"), 700: S("Kolkata", "কলকাতা"), 711: S("Howrah", "হাওড়া"),
  751: S("Bhubaneswar", "ভুবনেশ্বর"), 781: S("Guwahati", "গুয়াহাটি"), 800: S("Patna", "পাটনা"), 834: S("Ranchi", "রাঁচি"),
};
export function placeOfPin(pin: string): { city?: Bi; state?: Bi } {
  return { city: CITIES[pin.slice(0, 3)], state: STATES[pin.slice(0, 3)] ?? STATES[pin.slice(0, 2)] };
}
