"use client";

import Link from "next/link";
import { useState } from "react";
import { Crowd, CROWD_SIZE } from "@/components/art/Crowd";
import { Toran } from "@/components/art/Toran";
import { Road } from "@/components/street/Road";
import type { Level } from "@/content/levels";
import type { useMic } from "@/hooks/useMic";
import type { RoundState } from "@/hooks/useRound";
import { useText } from "@/hooks/useText";
import { Player } from "./Player";
import { PriceDrop } from "./PriceDrop";
import { ReadyBar } from "./ReadyBar";
import { RoundBar } from "./RoundBar";
import { Words } from "./Words";

/** More people stop to watch as the price moves further from the first one. */
const gathered = (level: Level, price: number) =>
  Math.min(CROWD_SIZE, 4 + Math.ceil((Math.abs(price - level.firstPrice) / level.firstPrice) * 12));

interface RoundScreenProps {
  level: Level;
  /** The level the road slides from. */
  from: number;
  state: RoundState;
  mic: ReturnType<typeof useMic>;
  onStart: () => void;
  onBuy: () => void;
  onSay: (text: string) => void;
}

/** The street, before and during a round. When the seller lets the player go, it sinks into the dusk. */
export function RoundScreen({ level, from, state, mic, onStart, onBuy, onSay }: RoundScreenProps) {
  const text = useText();
  const { phase, price, was, sellerLine } = state;
  const { status, start, meterRef } = mic;
  const [arrived, setArrived] = useState(from === level.id);
  // Words can give the mood away, so captions start off unless there is no voice to listen to.
  const [captionsChoice, setCaptions] = useState<boolean | null>(null);
  const captions = captionsChoice ?? !state.hasVoice;

  const away = phase === "choice";
  const talking = phase === "seller_talking";
  const listening = phase === "waiting" || phase === "player_talking";
  const calledBack = sellerLine?.id === "callback" && talking;

  return (
    <main ref={meterRef} className="street relative h-dvh overflow-hidden">
      <Road
        {...{ level, from, talking, away }}
        calm={phase !== "ready"}
        onArrive={() => setArrived(true)}
        price={<PriceDrop level={level} state={state} />}
      >
        {arrived && (
          <svg viewBox="-520 0 1040 560" aria-hidden className="scene">
            <g transform="translate(-237 66) scale(0.875)">
              <Crowd count={gathered(level, price)} leaning={listening} cheering={talking && was !== null} />
            </g>
          </svg>
        )}
      </Road>
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 bg-[#0e0833] transition-opacity duration-1000 ${away ? "opacity-65" : "opacity-0"}`}
      />
      <Player state={state} seated={level.seller === "hr" && arrived} />
      {arrived && <Words state={state} captions={captions} />}

      <Toran className="absolute top-0" />
      <Link
        href="/"
        className="absolute top-15 left-4 rounded-lg border-3 border-neel bg-malai px-3 pt-1 font-semibold hover:bg-white"
      >
        {text.leaveStall}
      </Link>
      {calledBack && (
        <p
          aria-hidden
          className="painted absolute inset-x-0 top-[16%] animate-pop text-center text-5xl text-haldi [--shade:var(--color-sindoor)] lg:text-7xl"
        >
          <span className="inline-block -rotate-3 rounded-2xl bg-neel px-6 pt-3 pb-2 lg:px-9 lg:pt-5 lg:pb-4">
            {text.callback}
          </span>
        </p>
      )}

      <section
        aria-label={text.yourSide}
        className="absolute inset-x-0 bottom-0 flex min-h-[calc(122*var(--u))] flex-col justify-center"
      >
        {phase !== "ready" ? (
          <RoundBar
            {...{ state, phase, captions, onBuy, onSay }}
            mic={status}
            onOpenMic={start}
            onToggleCaptions={() => setCaptions(!captions)}
          />
        ) : (
          <>
            <h1 className="sr-only">{text.sellers[level.seller].title}</h1>
            {arrived && <ReadyBar level={level} trouble={state.trouble} mic={status} onStart={onStart} />}
          </>
        )}
      </section>
    </main>
  );
}
