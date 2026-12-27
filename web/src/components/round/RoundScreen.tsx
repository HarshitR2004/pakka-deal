"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { MicPanel } from "@/components/ui/MicPanel";
import type { Level } from "@/content/levels";
import type { useMic } from "@/hooks/useMic";
import type { RoundState } from "@/hooks/useRound";
import { useText } from "@/hooks/useText";
import { useTyping } from "@/hooks/useTyping";
import { fill, rupees } from "@/lib/format";
import { Conversation } from "./Conversation";
import { Prompt } from "./Prompt";
import { Stage } from "./Stage";
import { TypedLine } from "./TypedLine";

interface RoundScreenProps {
  level: Level;
  state: RoundState;
  mic: ReturnType<typeof useMic>;
  onStart: () => void;
  onBuy: () => void;
  onSay: (text: string) => void;
}

export function RoundScreen({ level, state, mic, onStart, onBuy, onSay }: RoundScreenProps) {
  const text = useText();
  const { title, story, teaches } = text.sellers[level.seller];
  const typing = useTyping();
  // Words can give the mood away, so captions start off unless there is no voice to listen to.
  const [captionsChoice, setCaptions] = useState<boolean | null>(null);
  const captions = captionsChoice ?? !state.hasVoice;

  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[3fr_2fr] lg:grid-rows-1">
      <Stage level={level} state={state} />
      <section
        aria-label={text.yourSide}
        className="flex flex-col gap-4 bg-neel px-5 py-4 text-malai sm:px-8 lg:justify-center lg:gap-5 lg:px-12"
      >
        {state.phase === "ready" ? (
          <>
            <div>
              <h1 className="font-sign text-4xl leading-tight lg:text-5xl indic:leading-snug">{title}</h1>
              <p className="mt-3 text-xl text-pretty">{story}</p>
              <p className="mt-3 text-lg font-semibold text-haldi">{teaches}</p>
            </div>
            {state.trouble && (
              <p role="alert" className="text-lg font-semibold">
                {text.trouble[state.trouble]}
              </p>
            )}
            {mic.status === "off" || mic.status === "on" ? (
              <>
                <Button onClick={onStart} className="self-start">
                  {text.startBargaining}
                </Button>
                <p>
                  {text.howTo} {text.whenToBuy}
                </p>
              </>
            ) : (
              <MicPanel status={mic.status} meterRef={mic.meterRef} onStart={onStart} />
            )}
          </>
        ) : (
          <>
            <Conversation state={state} captions={captions} onToggleCaptions={() => setCaptions(!captions)} />
            <Prompt {...state} />
            <Button onClick={onBuy} disabled={!state.canBuy} className="w-full">
              <span key={state.price} className="inline-block animate-pop pt-1 text-2xl">
                {fill(text.buy, { PRICE: rupees(state.price) })}
              </span>
            </Button>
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
