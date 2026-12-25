"use client";

import { RevealScreen } from "@/components/reveal/RevealScreen";
import { ButtonLink } from "@/components/ui/Button";
import type { Level } from "@/content/levels";
import { useProgress } from "@/hooks/useProgress";
import { useRound } from "@/hooks/useRound";
import { isOpen } from "@/lib/progress";
import { RoundScreen } from "./RoundScreen";

export function Game({ level }: { level: Level }) {
  const { state, mic, start, say, replay } = useRound(level);
  const progress = useProgress();

  if (!isOpen(level, progress)) {
    return (
      <main className="grid min-h-dvh place-content-center justify-items-center gap-5 px-6 text-center">
        <h1 className="font-sign text-5xl">This stall isn&apos;t open yet</h1>
        <p className="text-xl">{level.opensWith?.label} to open it.</p>
        <ButtonLink href="/">Back to the bazaar</ButtonLink>
      </main>
    );
  }

  if (state.reveal) {
    return <RevealScreen level={level} reveal={state.reveal} onRetry={start} onReplay={replay} />;
  }

  return <RoundScreen level={level} state={state} mic={mic} onStart={start} onSay={say} />;
}
