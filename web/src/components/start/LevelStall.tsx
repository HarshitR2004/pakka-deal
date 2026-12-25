import { Stall } from "@/components/art/Stall";
import { ButtonLink } from "@/components/ui/Button";
import { PriceTag } from "@/components/ui/PriceTag";
import { Stars } from "@/components/ui/Stars";
import type { Level } from "@/content/levels";

interface LevelStallProps {
  level: Level;
  open: boolean;
  /** Undefined until the level has been finished once. */
  best?: number;
}

export function LevelStall({ level, open, best }: LevelStallProps) {
  const playable = open && !level.comingSoon;
  const shutter = level.comingSoon ? "जल्द आ रहे हैं" : open ? undefined : "बंद है";

  return (
    <li className="grid grid-rows-subgrid row-span-3">
      <div className="mx-auto w-full max-w-md self-end px-5 lg:px-8">
        <Stall level={level} shutter={shutter}>
          <PriceTag amount={level.firstPrice} note={level.id === 3 ? "a year" : undefined} />
        </Stall>
      </div>
      <div aria-hidden className="kerb h-3" />
      <div className="bg-neel px-6 pt-6 pb-10 text-malai lg:px-10">
        <div className="mx-auto flex h-full max-w-sm flex-col">
          <div className="flex items-start justify-between gap-4">
            <h2 className="font-sign text-3xl leading-tight">{level.title}</h2>
            <Stars won={best ?? 0} className="mt-1 h-6 shrink-0" />
          </div>
          <p className="mt-1 mb-5 text-lg">{level.teaches}</p>
          <div className="mt-auto flex min-h-12 items-center">
            {playable ? (
              <ButtonLink href={`/play/${level.id}/`} tone="rani">
                {best === undefined ? "Start bargaining" : "Play again"}
              </ButtonLink>
            ) : (
              <p className="font-semibold text-haldi">
                {level.comingSoon ? "Opening soon" : `Locked. ${level.opensWith?.label}.`}
              </p>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
