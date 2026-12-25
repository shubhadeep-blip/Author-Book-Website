import { useLang } from "../i18n";

/** Whom a signed copy is for, and a short message. */
export interface Dedication { name: string; message: string }
export const NO_DEDICATION: Dedication = { name: "", message: "" };
/** As it stands on the title page: name and message, one to a line. */
export const written = (d: Dedication) => [d.name.trim(), d.message.trim()].filter(Boolean).join("\n").normalize("NFC");

export default function DedicationForm({ id, value, onChange, onSee }: {
  id: string;
  value: Dedication;
  onChange: (d: Dedication) => void;
  onSee: () => void;
}) {
  const { L, num } = useLang();
  const row = (key: keyof Dedication, label: string, max: number, hint: string) => (
    <div className="mt-6">
      <label htmlFor={`${id}-${key}`} className="mb-2 flex font-semibold justify-between gap-4">
        <span>{label}</span><span className="label font-normal">{num(value[key].length)} / {num(max)}</span>
      </label>
      <input
        id={`${id}-${key}`} className="field" maxLength={max} autoComplete="off" placeholder={hint}
        value={value[key]} onChange={(e) => onChange({ ...value, [key]: e.target.value })}
      />
    </div>
  );
  return (
    <div>
      {row("name", L("Who is it for?", "কার জন্য?"), 30, L("A name, in Bengali or English", "একটা নাম, বাংলা বা ইংরেজিতে"))}
      {row("message", L("A short message", "ছোট্ট একটা কথা"), 60, L("Optional", "না লিখলেও চলবে"))}
      <p className="label mt-4">{L("Sayak will write this by hand, so it will look different. He may shorten it.", "সায়ক এটা নিজের হাতে লিখবেন, তাই দেখতে অন্যরকম হবে। একটু ছোটও করে নিতে পারেন।")}</p>
      <button className="pill mt-6" onClick={onSee} disabled={!written(value)}>{L("See it on the title page", "প্রথম পাতায় দেখুন")}</button>
    </div>
  );
}
