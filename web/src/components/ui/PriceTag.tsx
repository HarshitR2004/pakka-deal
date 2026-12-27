import type { CSSProperties } from "react";
import { rupees } from "@/lib/format";

/** Painted price plate, sized to the stall it hangs on. Pops each time the price changes. */
export function PriceTag({ amount, item, note }: { amount: number; item: string; note?: string }) {
  return (
    <p
      key={amount}
      className="enamel animate-pop rounded-md px-[4cqw] pt-[1.8cqw] pb-[1cqw] text-center font-sign text-[8.5cqw] leading-none whitespace-nowrap text-neel"
      style={{ "--plate": "var(--color-malai)" } as CSSProperties}
    >
      <span className="mb-[0.8cqw] block font-sans text-[4.2cqw] font-semibold">{item}</span>
      {rupees(amount)}
      {note && <span className="ml-[1.5cqw] font-sans text-[4cqw] font-semibold">{note}</span>}
    </p>
  );
}
