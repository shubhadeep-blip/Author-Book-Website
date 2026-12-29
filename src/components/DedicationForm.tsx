import { useLang } from "../i18n";
import { sound } from "../audio";

/** Whom a signed copy is for, and a short message. */
export interface Dedication { name: string; message: string }
export const NO_DEDICATION: Dedication = { name: "", message: "" };
/** As it stands on the title page: name and message, one to a line. */
export const written = (d: Dedication) => [d.name.trim(), d.message.trim()].filter(Boolean).join("\n").normalize("NFC");

export default function DedicationForm({ id, value, onChange }: { id: string; value: Dedication; onChange: (d: Dedication) => void }) {
  const { L, num } = useLang();
  const row = (key: keyof Dedication, label: string, max: number, hint: string) => (
    <div className="mt-7">
      <label htmlFor={`${id}-${key}`} className="flex items-baseline justify-between gap-4">
        <span>{label}</span><span className="label" aria-hidden>{num(value[key].length)} / {num(max)}</span>
      </label>
      <input
        id={`${id}-${key}`} className="field" maxLength={max} autoComplete="off" placeholder={hint}
        value={value[key]} onChange={(e) => { if (e.target.value.length > value[key].length) sound.pen(); onChange({ ...value, [key]: e.target.value }); }}
      />
    </div>
  );
  return (
    <>
      {row("name", L("Who is it for?", "কার জন্য?"), 30, L("A name, in Bengali or English", "একটা নাম, বাংলা বা ইংরেজিতে"))}
      {row("message", L("A short message", "ছোট্ট একটা কথা"), 60, L("Optional", "না লিখলেও চলবে"))}
      <p className="label mt-4">{L("His own handwriting will look different, and he may shorten a long message.", "ওঁর নিজের হাতের লেখা দেখতে অন্যরকম হবে, লম্বা কথা একটু ছোটও করে নিতে পারেন।")}</p>
    </>
  );
}
