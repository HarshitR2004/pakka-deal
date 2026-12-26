"use client";

import { RevealScreen } from "@/components/reveal/RevealScreen";
import { SayAgain } from "@/components/reveal/SayAgain";
import type { Level } from "@/content/levels";
import { useLanguage } from "@/hooks/useLanguage";
import { useRound } from "@/hooks/useRound";
import { RoundScreen } from "./RoundScreen";

export function Game({ level }: { level: Level }) {
  const [language] = useLanguage();
  const { state, mic, start, buy, sayAgain, say, replay } = useRound(level, language.code);

  if (state.reveal) {
    const { key_moment } = state.reveal;
    return (
      <RevealScreen level={level} reveal={state.reveal} onRetry={start} onReplay={replay}>
        {key_moment.kind === "hesitant" && (
          <SayAgain moment={key_moment} state={state} mic={mic} onSayAgain={sayAgain} onSay={say} />
        )}
      </RevealScreen>
    );
  }

  return <RoundScreen level={level} state={state} mic={mic} onStart={start} onBuy={buy} onSay={say} />;
}
