import type { ReactNode } from "react";
import { SET, SITE } from "../site.config";
import { useLang } from "../i18n";
import type { Bill } from "../bill";
import { Price } from "./Paper";

/** The way to the total, a line to each sum. `fee`: what paying in cash costs. `brief`: at the checkout, where it is too late to be told how delivery comes free. */
export default function Sums({ bill, fee = 0, brief = false }: { bill: Bill; fee?: number; brief?: boolean }) {
  const { L, num, money } = useLang();
  const percent = Math.round(SET.off * 100);
  const line = (k: ReactNode, v: ReactNode) => <div className="cart-line"><dt>{k}</dt><dd>{v}</dd></div>;
  return (
    <dl className="cart-sum">
      {line(L("Books", "বই"), <Price of={bill.subtotal} size="s" />)}
      {bill.off > 0 && line(<span className="save">{L(`${SET.name.en}, ${percent}% off`, `${SET.name.bn}, ${num(percent)}% ছাড়`)}</span>, <span className="save"><Price of={bill.off} size="s" minus /></span>)}
      {line(
        brief ? L("Delivery", "ডেলিভারি") : bill.delivery ? L(`Delivery in India, free from ${money(SITE.freeFrom)}`, `ভারতের মধ্যে ডেলিভারি, ${money(SITE.freeFrom)} থেকে বিনামূল্যে`) : L("Delivery in India", "ভারতের মধ্যে ডেলিভারি"),
        bill.delivery ? <Price of={bill.delivery} size="s" /> : L("Free", "বিনামূল্যে")
      )}
      {fee > 0 && line(L("Cash on delivery", "ডেলিভারির সময় নগদ"), <Price of={fee} size="s" />)}
    </dl>
  );
}
