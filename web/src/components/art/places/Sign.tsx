import { STAR } from "@/components/ui/Stars";
import type { SellerId } from "@/content/levels";

const PAINT: Record<SellerId, string> = {
  sabzi: "fill-mehndi",
  jacket: "fill-sindoor",
  auto: "fill-rani",
  mobile: "fill-mor",
  landlord: "fill-rani",
  hr: "fill-neel",
};

/** The painted board with the stars won above it, at the top of every place, around `y`. */
export function Sign({ seller, stars, y = 31, children }: { seller: SellerId; stars: number; y?: number; children: string }) {
  return (
    <g transform={`translate(0 ${y - 31})`}>
      <rect x="152" y="-24" width="96" height="34" rx="8" className="fill-neel" />
      {[1, 2, 3].map((star) => (
        <path
          key={star}
          d={STAR}
          transform={`translate(${132 + star * 28} -21)`}
          strokeWidth="1.5"
          className={star <= stars ? "fill-haldi stroke-haldi" : "stroke-malai"}
        />
      ))}
      <rect x="70" y="4" width="260" height="54" rx="8" className={PAINT[seller]} />
      <rect x="76" y="10" width="248" height="42" rx="5" className="stroke-haldi" strokeWidth="2" />
      <text x="200" y="42" textAnchor="middle" stroke="none" fontSize="30" className="fill-malai font-sign">
        {children}
      </text>
    </g>
  );
}
