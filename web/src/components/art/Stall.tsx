import type { ReactNode } from "react";
import { Shutter } from "./Shutter";
import type { Level, SellerId } from "@/content/levels";
import { useText } from "@/hooks/useText";
import type { Expression } from "./Face";
import { GOODS } from "./Goods";
import { SellerFigure } from "./SellerFigure";

const PAINT: Record<SellerId, { wall: string; awning: string; sign: string; counter: string }> = {
  sabzi: { wall: "fill-mor", awning: "fill-rani", sign: "fill-mehndi", counter: "fill-rani" },
  jacket: { wall: "fill-rani", awning: "fill-mor", sign: "fill-sindoor", counter: "fill-mor" },
  auto: { wall: "fill-mor", awning: "fill-mehndi", sign: "fill-rani", counter: "fill-mehndi" },
  mobile: { wall: "fill-sindoor", awning: "fill-neel", sign: "fill-mor", counter: "fill-neel" },
  landlord: { wall: "fill-mor", awning: "fill-mehndi", sign: "fill-rani", counter: "fill-mehndi" },
  hr: { wall: "fill-mehndi", awning: "fill-sindoor", sign: "fill-neel", counter: "fill-sindoor" },
};

const STRIPES = Array.from({ length: 10 }, (_, i) => i);
const PETALS = Array.from({ length: 13 }, (_, i) => 32 + i * 28);

interface StallProps {
  level: Level;
  expression?: Expression;
  talking?: boolean;
  /** Painted on a closed shutter, which then hides the seller. */
  shutter?: string;
  /** Sits on the front of the counter, usually the price. */
  children?: ReactNode;
}

export function Stall({ level, expression, talking, shutter, children }: StallProps) {
  const text = useText();
  const { wall, awning, sign, counter } = PAINT[level.seller];
  const goods = GOODS[level.seller];

  return (
    <div className="@container relative">
      <svg
        viewBox="0 0 400 400"
        aria-hidden
        className="block w-full overflow-visible stroke-neel"
        fill="none"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <rect x="20" y="70" width="360" height="250" className={wall} />
        {!shutter && (
          <>
            {goods?.wall}
            <g transform="translate(200 188)">
              <SellerFigure seller={level.seller} expression={expression} talking={talking} />
            </g>
          </>
        )}
        <path d="M20 60v333M380 60v333" strokeWidth="9" />
        <rect x="8" y="314" width="384" height="84" className={counter} />
        <rect x="8" y="314" width="384" height="12" className="fill-haldi" />
        {PETALS.map((x) => (
          <path key={x} d={`M${x - 14} 398q0-18 14-22q14 4 14 22z`} className="fill-haldi" strokeWidth="2" />
        ))}
        {shutter ? <Shutter label={shutter} className={wall} /> : goods?.counter}
        {STRIPES.map((i) => (
          <path
            key={i}
            d={`M${24 + i * 35.2} 52h35.2L${40 * (i + 1)} 106a20 16 0 0 1-40 0z`}
            className={i % 2 ? "fill-malai" : awning}
          />
        ))}
        <rect x="70" y="4" width="260" height="54" rx="8" className={sign} />
        <rect x="76" y="10" width="248" height="42" rx="5" className="stroke-haldi" strokeWidth="2" />
        <text
          x="200"
          y="42"
          textAnchor="middle"
          stroke="none"
          fontSize="30"
          className="fill-malai font-sign"
        >
          {text.sellers[level.seller].sign}
        </text>
      </svg>
      <div className="absolute inset-x-0 bottom-[2.5%] flex h-[16%] items-center justify-center">{children}</div>
    </div>
  );
}
