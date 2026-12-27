import type { ReactNode } from "react";
import type { Level, SellerId } from "@/content/levels";
import { useText } from "@/hooks/useText";
import type { Expression } from "./Face";
import { Cover, type Door } from "./places/Cover";
import { Auto } from "./places/Auto";
import { House } from "./places/House";
import { Office } from "./places/Office";
import { Shop } from "./places/Shop";
import { SellerFigure } from "./SellerFigure";

export interface PlaceProps {
  /** The name painted on the board. */
  sign: string;
  /** The most stars won here. */
  stars: number;
  /** The seller, who stands behind the counter and in front of the wall. */
  children: ReactNode;
}

function Place({ seller, ...rest }: PlaceProps & { seller: SellerId }) {
  switch (seller) {
    case "auto":
      return <Auto {...rest} />;
    case "landlord":
      return <House {...rest} />;
    case "hr":
      return <Office {...rest} />;
    default:
      return <Shop shop={seller} {...rest} />;
  }
}

/** The auto waits a little way off and pulls up. */
const PARKING: Record<Door, string> = { closed: "waiting-off", closing: "waiting-off", opening: "animate-pull-up" };

interface StallProps {
  level: Level;
  expression?: Expression;
  talking?: boolean;
  stars: number;
  door: Door;
  /** Sits on the front of the counter, usually the price. */
  children?: ReactNode;
}

/** A seller at work: behind a stall, in an auto, outside a house or in an office. */
export function Stall({ level: { seller }, expression, talking, stars, door, children }: StallProps) {
  const text = useText();
  return (
    <div className={`@container relative ${seller === "auto" ? PARKING[door] : ""}`}>
      <svg
        viewBox="0 0 400 400"
        aria-hidden
        className="block w-full overflow-visible stroke-neel"
        fill="none"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <Place seller={seller} sign={text.sellers[seller].sign} stars={stars}>
          <g transform="translate(200 188)">
            <SellerFigure seller={seller} expression={expression} talking={talking} />
          </g>
          <Cover seller={seller} door={door} />
        </Place>
      </svg>
      <div className="absolute inset-x-0 bottom-[2.5%] flex h-[16%] items-center justify-center">{children}</div>
    </div>
  );
}
