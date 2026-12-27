"use client";

import { useState } from "react";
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
  const { state, mic, start, leave, buy, sayAgain, say } = useRound(level, language.code);

  // Once the player has bargained here, the road stays where it is.
  const [settled, setSettled] = useState(false);
  const { reveal } = state;

  function begin() {
    setSettled(true);
    void start();
  }

  return (
    <AtStall value={level.seller}>
      {reveal ? (
        <RevealScreen level={level} reveal={reveal} onRetry={start}>
          {reveal.key_moment.kind === "hesitant" && (
            <SayAgain moment={reveal.key_moment} state={state} mic={mic} onSayAgain={sayAgain} onSay={say} />
          )}
        </RevealScreen>
      ) : (
        <RoundScreen
          {...{ level, state, mic }}
          from={settled ? level.id : from}
          onStart={begin}
          onLeave={leave}
          onBuy={buy}
          onSay={say}
        />
      )}
    </AtStall>
  );
}
