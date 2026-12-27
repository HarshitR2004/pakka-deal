import { Spoken } from "@/components/ui/Spoken";
import type { RoundState } from "@/hooks/useRound";
import { useText } from "@/hooks/useText";

const BUBBLE = "absolute animate-pop rounded-2xl border-3 border-neel px-4 pt-2 pb-1.5 text-lg leading-snug";

/** Speech bubbles in the street: the seller's beside the sign, the player's beside their character. */
export function Words({ state: { phase, sellerLine, playerLine }, captions }: { state: RoundState; captions: boolean }) {
  const text = useText();
  const line = phase === "ready" ? text.callback : captions && phase !== "player_talking" && sellerLine?.text;
  return (
    <>
      {line && (
        <p
          key={line}
          className={`${BUBBLE} bottom-[calc(392*var(--u))] left-[calc(50%+168*var(--u))] max-w-[min(22rem,calc(50vw-180*var(--u)))] origin-bottom-left rounded-bl-none bg-malai font-semibold`}
        >
          {phase === "ready" ? line : <Spoken>{line}</Spoken>}
        </p>
      )}
      {phase !== "ready" && playerLine && (
        <p
          key={playerLine}
          className={`${BUBBLE} bottom-[calc(215*var(--u))] left-[calc(50%+318*var(--u))] max-w-[min(18rem,calc(50vw-330*var(--u)))] origin-bottom-left rounded-bl-none bg-mor text-malai`}
        >
          <span className="sr-only">{text.you}: </span>
          {playerLine}
        </p>
      )}
    </>
  );
}
