import { PriceTag } from "@/components/ui/PriceTag";
import type { Level } from "@/content/levels";
import type { RoundState } from "@/hooks/useRound";
import { useText } from "@/hooks/useText";
import { fill, rupees } from "@/lib/format";

/** The price on the counter. Each time it moves, the old one is crossed out and the difference pops up above it for a while. */
export function PriceDrop({ level, state: { price, was } }: { level: Level; state: RoundState }) {
  const text = useText();
  return (
    <div className="relative">
      <PriceTag key={price} amount={price} item={text.sellers[level.seller].item} note={level.per && text.per[level.per]} />
      {was !== null && (
        <div key={`from-${was}`} className="pointer-events-none absolute inset-x-0 bottom-full flex flex-col items-center">
          <p className="animate-drop-in rounded-full border-[0.7cqw] border-malai bg-sindoor px-[4cqw] pt-[1.8cqw] pb-[1.2cqw] font-sign text-[8cqw] leading-none whitespace-nowrap text-malai">
            {fill(text.off, { PRICE: rupees(Math.abs(was - price)) })}
          </p>
          <p className="mt-[0.8cqw] mb-[1cqw] rounded bg-neel px-[2cqw] pt-[1cqw] pb-[0.4cqw] text-[5cqw] leading-none font-bold text-malai">
            <s className="decoration-sindoor decoration-[0.8cqw]">{rupees(was)}</s>
          </p>
        </div>
      )}
    </div>
  );
}
