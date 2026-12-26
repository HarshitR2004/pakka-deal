"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { MicPanel } from "@/components/ui/MicPanel";
import type { Level } from "@/content/levels";
import type { useMic } from "@/hooks/useMic";
import type { RoundState } from "@/hooks/useRound";
import type { Trouble } from "@/lib/protocol";
import { Conversation } from "./Conversation";
import { Prompt } from "./Prompt";
import { Stage } from "./Stage";
import { TypedLine } from "./TypedLine";

const TROUBLE: Record<Trouble, string> = {
  crowded: "The market is crowded. Try again in a minute.",
  lost: "The line to the seller dropped. That round doesn't count, so start again.",
  unreachable: "The seller hasn't opened shop. Check that the game server is running, then try again.",
};

const never = () => () => {};
const useTyping = () =>
  useSyncExternalStore(never, () => new URLSearchParams(location.search).has("type"), () => false);

interface RoundScreenProps {
  level: Level;
  state: RoundState;
  mic: ReturnType<typeof useMic>;
  onStart: () => void;
  onSay: (text: string) => void;
}

export function RoundScreen({ level, state, mic, onStart, onSay }: RoundScreenProps) {
  const typing = useTyping();
  // Words can give the mood away, so captions start off unless there is no voice to listen to.
  const [captionsChoice, setCaptions] = useState<boolean | null>(null);
  const captions = captionsChoice ?? !state.hasVoice;

  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[3fr_2fr] lg:grid-rows-1">
      <Stage level={level} state={state} />
      <section
        aria-label="Your side"
        className="flex flex-col gap-4 bg-neel px-5 py-4 text-malai sm:px-8 lg:justify-center lg:gap-5 lg:px-12"
      >
        {state.phase === "ready" ? (
          <>
            <div>
              <h1 className="font-sign text-4xl leading-tight lg:text-5xl">{level.title}</h1>
              <p className="mt-3 text-xl text-pretty">{level.story}</p>
              <p className="mt-3 text-lg font-semibold text-haldi">{level.teaches}.</p>
            </div>
            {state.trouble && (
              <p role="alert" className="text-lg font-semibold">
                {TROUBLE[state.trouble]}
              </p>
            )}
            {mic.status === "off" || mic.status === "on" ? (
              <>
                <Button onClick={onStart} className="self-start">
                  Start bargaining
                </Button>
                <p>You play by speaking, in Hindi, English or a mix. Take your time: a nervous pause costs nothing.</p>
              </>
            ) : (
              <MicPanel status={mic.status} meterRef={mic.meterRef} onStart={onStart} />
            )}
          </>
        ) : (
          <>
            <Conversation state={state} captions={captions} onToggleCaptions={() => setCaptions(!captions)} />
            <Prompt {...state} />
            {typing && !state.hasVoice && <TypedLine onSay={onSay} />}
            <div className="border-t-2 border-malai/25 pt-4">
              <MicPanel status={mic.status} meterRef={mic.meterRef} onStart={mic.start} />
              {!state.hasVoice && !typing && (
                <p className="mt-2">The voice server isn&apos;t connected yet, so the seller can&apos;t hear you.</p>
              )}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
