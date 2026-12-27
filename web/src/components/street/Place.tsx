import type { CSSProperties } from "react";
import { SETTINGS } from "@/components/art/settings";
import { LEVELS, type Level } from "@/content/levels";

const HALF = "calc(var(--step) / 2)";
/** The two ends of the road run on past the window. */
const ON_AND_ON = "100vw";

/** The surroundings of one seller, cut off where the next place begins. Centred on where the seller stands. */
export function Place({ level: { id, seller }, calm }: { level: Level; calm: boolean }) {
  const { Back, sky, wall } = SETTINGS[seller];
  const reach = {
    "--left": id === LEVELS[0].id ? ON_AND_ON : HALF,
    "--right": id === LEVELS[LEVELS.length - 1].id ? ON_AND_ON : HALF,
    background: sky,
  } as CSSProperties;
  return (
    <div style={reach} className="absolute inset-y-0 right-[calc(-1*var(--right))] left-[calc(-1*var(--left))] overflow-hidden">
      <svg
        viewBox="-520 0 1040 560"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`absolute bottom-0 left-[calc(var(--left)-520*var(--u))] h-[calc(560*var(--u))] w-[calc(1040*var(--u))] overflow-visible transition-opacity duration-700 ${
          calm ? "opacity-70" : ""
        }`}
      >
        <Back />
      </svg>
      {wall && <div className="absolute inset-0 border-x-[length:calc(13*var(--u))]" style={{ borderColor: wall }} />}
    </div>
  );
}
