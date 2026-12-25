"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { MicPanel } from "@/components/ui/MicPanel";
import type { Level } from "@/content/levels";
import { useMic } from "@/hooks/useMic";
import type { RoundState } from "@/hooks/useRound";
import type { ClientMessage } from "@/lib/protocol";
import { Conversation } from "./Conversation";
import { Stage } from "./Stage";
import { TalkBar } from "./TalkBar";

interface RoundScreenProps {
  level: Level;
  state: RoundState;
  onStart: () => void;
  send: (message: ClientMessage) => void;
}

export function RoundScreen({ level, state, onStart, send }: RoundScreenProps) {
  const mic = useMic();
  // Words can give the mood away, so captions start off unless there is no voice to listen to.
  const [captionsChoice, setCaptions] = useState<boolean | null>(null);
  const captions = captionsChoice ?? !state.hasVoice;

  function begin() {
    void mic.start();
    onStart();
  }

  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[3fr_2fr] lg:grid-rows-1">
      <Stage level={level} state={state} />
      <section aria-label="Your side" className="flex flex-col gap-4 bg-neel px-5 py-4 text-malai sm:px-8 lg:justify-center lg:gap-5 lg:px-12">
        {state.phase === "ready" ? (
          <>
            <div>
              <h1 className="font-sign text-4xl leading-tight lg:text-5xl">{level.title}</h1>
              <p className="mt-3 text-xl text-pretty">{level.story}</p>
              <p className="mt-3 text-lg font-semibold text-haldi">{level.teaches}.</p>
            </div>
            <Button onClick={begin} className="self-start">
              Start bargaining
            </Button>
            <p>The mic stays on for the whole round. Take your time: a nervous pause never costs you anything.</p>
          </>
        ) : (
          <>
            <Conversation state={state} captions={captions} onToggleCaptions={() => setCaptions(!captions)} />
            <TalkBar state={state} send={send} />
            <div className="border-t-2 border-malai/25 pt-4">
              <MicPanel status={mic.status} meterRef={mic.meterRef} onStart={mic.start} />
              {!state.hasVoice && (
                <p className="mt-2">The seller can&apos;t hear you in this preview yet. Type or tap your lines instead.</p>
              )}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
