import type { ReactNode } from "react";
import type { Door } from "@/components/art/places/Cover";
import { SETTINGS } from "@/components/art/settings";
import { Stall } from "@/components/art/Stall";
import { PriceTag } from "@/components/ui/PriceTag";
import { LEVELS, type Level } from "@/content/levels";
import { useCalm } from "@/hooks/useCalm";
import { useProgress } from "@/hooks/useProgress";
import { useText } from "@/hooks/useText";
import { Place } from "./Place";
import { Slide } from "./Slide";

/** Idle stalls sit closer than their places do, so that they peek in at the edges of the window. */
const PULL = 110;

interface RoadProps {
  level: Level;
  /** The level the player came from, or this one. */
  from: number;
  /** Slows and fades what moves in the background, while someone talks. */
  calm: boolean;
  talking: boolean;
  /** The player is leaving, so the seller looks further off. */
  away: boolean;
  onArrive: () => void;
  /** Hangs on the seller's counter. */
  price: ReactNode;
  /** Stands between the background and the stalls. */
  children: ReactNode;
}

/** Six places on one road. The player's is in the middle, and only those beside it are drawn. */
export function Road({ level, from, calm, talking, away, onArrive, price, children }: RoadProps) {
  const text = useText();
  const progress = useProgress();
  const backs = useCalm(calm);
  const at = level.id;
  const near = LEVELS.filter(({ id }) => id >= Math.min(from, at) - 1 && id <= Math.max(from, at) + 1);
  const door = (id: number): Door => (id === at ? "opening" : id === from ? "closing" : "closed");

  return (
    <>
      <div ref={backs} aria-hidden>
        {near.map((stop) => (
          <Slide key={stop.id} id={stop.id} {...{ at, from }} className="inset-y-0 left-1/2">
            <Place level={stop} calm={calm} />
          </Slide>
        ))}
      </div>
      {children}
      {near.map((stop) => {
        const { id, seller, firstPrice, per } = stop;
        const { Front } = SETTINGS[seller];
        const here = id === at;
        return (
          <Slide
            key={id}
            {...{ id, at, from }}
            pull={PULL}
            onArrive={here ? onArrive : undefined}
            className="bottom-[calc(130*var(--u))] left-[calc(50%-175*var(--u))] w-[calc(350*var(--u))]"
          >
            {Front && here && <Front />}
            <div className={`origin-bottom transition duration-1000 ease-out ${here && away ? "scale-70 saturate-50" : ""}`}>
              <Stall level={stop} talking={here && talking} stars={progress[id] ?? 0} door={door(id)}>
                {here ? (
                  price
                ) : (
                  <PriceTag amount={firstPrice} item={text.sellers[seller].item} note={per && text.per[per]} />
                )}
              </Stall>
            </div>
          </Slide>
        );
      })}
    </>
  );
}
