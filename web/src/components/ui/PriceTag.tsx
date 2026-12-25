import type { CSSProperties } from "react";
import { rupees } from "@/lib/format";

/** Painted price plate, sized to the stall it hangs on. Pops each time the price changes. */
export function PriceTag({ amount, note }: { amount: number; note?: string }) {
  return (
    <p
      key={amount}
      className="enamel animate-pop rounded-md px-[5cqw] pt-[1.6cqw] pb-[1cqw] font-sign text-[9cqw] leading-none text-neel"
      style={{ "--plate": "var(--color-malai)" } as CSSProperties}
    >
      {rupees(amount)}
      {note && <span className="ml-[1.5cqw] font-sans text-[4cqw] font-semibold">{note}</span>}
    </p>
  );
}
