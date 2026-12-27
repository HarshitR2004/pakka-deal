import { useText } from "@/hooks/useText";
import { STAR_MARKS } from "@/lib/bargain";
import { fill, rupees } from "@/lib/format";

interface PriceTrackProps {
  first: number;
  secret: number;
  final: number | null;
}

/** How far the player pulled the price from the first price towards the secret one. */
export function PriceTrack({ first, secret, final }: PriceTrackProps) {
  const text = useText();
  const won = final === null ? 0 : Math.min(100, Math.max(0, ((first - final) / (first - secret)) * 100));

  return (
    <div className="@container mt-7">
      <dl className="grid grid-cols-3 gap-3 [&_dd]:font-sign [&_dd]:text-[min(2.25rem,6cqw)]">
        <div>
          <dt>{text.firstPrice}</dt>
          <dd>{rupees(first)}</dd>
        </div>
        <div className="text-center">
          <dt>{text.youPaid}</dt>
          <dd className="text-rani">{final === null ? text.nothing : rupees(final)}</dd>
        </div>
        <div className="text-right">
          <dt>{text.secretPrice}</dt>
          <dd>{rupees(secret)}</dd>
        </div>
      </dl>
      <div aria-hidden className="relative mt-3 h-5 rounded-full bg-neel/15">
        <div className="h-full origin-left rounded-full bg-rani" style={{ width: `${won}%` }} />
        {STAR_MARKS.map((mark) => (
          <span key={mark} className="absolute inset-y-0 w-0.5 bg-neel" style={{ left: `${mark}%` }} />
        ))}
      </div>
      <div aria-hidden className="relative mt-1 h-5 text-sm font-semibold">
        {STAR_MARKS.map((mark, i) => (
          <span key={mark} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${mark}%` }}>
            {text.starMarks[i]}
          </span>
        ))}
      </div>
      {final !== null && <p className="mt-2 text-lg">{fill(text.wonShare, { SHARE: Math.floor(won) })}</p>}
    </div>
  );
}
