import { SITE } from "../site.config";
import { useLang, type Lang } from "../i18n";

/** A day, as it is written on an order. In Kolkata, wherever the reader is. */
export const dayOf = (at: number, lang: Lang, month: "long" | "short" = "long") =>
  new Intl.DateTimeFormat(lang === "bn" ? "bn-IN" : "en-IN", { day: "numeric", month, year: "numeric", timeZone: "Asia/Kolkata" }).format(at);

/** The card of a lending library: it fills in as the reader types, and is stamped with the day the account was made. Only a picture: what it says is on the page too. */
export default function ReaderCard({ name, email, since }: { name: string; email: string; since?: number }) {
  const { lang, L, pick } = useLang();
  return (
    <div className="ticket" data-stamped={since !== undefined || undefined} aria-hidden>
      <div className="ticket-in">
        <p className="ticket-head"><span className="title-2">{pick(SITE.author)}</span><span className="label">{L("Reader’s card", "পাঠকের কার্ড")}</span></p>
        <dl>
          <div><dt className="label">{L("Name", "নাম")}</dt><dd>{name}</dd></div>
          <div><dt className="label">{L("Email", "ইমেল")}</dt><dd>{email}</dd></div>
          <div><dt className="label">{L("Since", "তারিখ")}</dt><dd /></div>
        </dl>
        {since !== undefined && <span className="ticket-stamp">{dayOf(since, lang, "short")}</span>}
      </div>
    </div>
  );
}
