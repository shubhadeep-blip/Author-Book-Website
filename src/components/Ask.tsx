import type { InputHTMLAttributes, ReactNode } from "react";

/** The figures in what was typed, in English or in Bengali. */
export const figures = (s: string) => s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/\D/g, "");

/** A field: one line with its name on it, which moves up out of the way as soon as it is typed in. `bad`: what is wrong with it. */
export default function Ask({ id, label, value, onType, bad, before, className = "", ...input }: {
  id: string;
  label: string;
  value: string;
  onType: (v: string) => void;
  bad?: ReactNode;
  before?: string;
  className?: string;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <div className={`ask ${className}`} data-full={value !== "" || undefined} data-bad={Boolean(bad) || undefined}>
      <label htmlFor={id}>{label}</label>
      <div className="ask-line">
        {before && <span aria-hidden>{before}</span>}
        <input
          id={id} className="field" type="text" autoComplete="off" value={value} required onChange={(e) => onType(e.target.value)}
          aria-invalid={Boolean(bad)} aria-describedby={bad ? `${id}-note` : undefined} {...input}
        />
      </div>
      {bad && <p id={`${id}-note`} className="label">{bad}</p>}
    </div>
  );
}
