"use client";

import { RevealScreen } from "@/components/reveal/RevealScreen";
import { SayAgain } from "@/components/reveal/SayAgain";
import type { Level } from "@/content/levels";
import { useLanguage } from "@/hooks/useLanguage";
import { useRound } from "@/hooks/useRound";
import { AtStall } from "@/hooks/useText";
import { RoundScreen } from "./RoundScreen";

/** One level, from walking up to the seller to the bill. `from` is the level the player came from. */
export function Game({ level, from }: { level: Level; from: number }) {
  const [language] = useLanguage();
  const { state, mic, start, buy, sayAgain, say, replay } = useRound(level, language.code);

  const { reveal } = state;

  return (
    <AtStall value={level.seller}>
      {reveal ? (
        <RevealScreen level={level} reveal={reveal} onRetry={start} onReplay={replay}>
          {reveal.key_moment.kind === "hesitant" && (
            <SayAgain moment={reveal.key_moment} state={state} mic={mic} onSayAgain={sayAgain} onSay={say} />
          )}
        </RevealScreen>
      ) : (
        <RoundScreen level={level} from={state.phase === "ready" ? from : level.id} state={state} mic={mic} onStart={start} onBuy={buy} onSay={say} />
      )}
    </AtStall>
  );
}
