"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import type { Level } from "@/content/levels";
import { Recording } from "@/lib/audio/recording";
import { openRound } from "@/lib/connection";
import { parseProgress, readSaved, saveStars } from "@/lib/progress";
import type { Phase, Reveal, RoundConnection, ServerMessage } from "@/lib/protocol";
import { useMic } from "./useMic";

export interface RoundState {
  /** "ready" is before the round starts. The rest come from the server. */
  phase: "ready" | Phase;
  hasVoice: boolean;
  price: number;
  sellerLine: { id: string; text: string } | null;
  playerLine: string | null;
  hint: { text: string; say: string } | null;
  trouble: "crowded" | "lost" | null;
  reveal: Reveal | null;
}

type Action = ServerMessage | { type: "opened"; hasVoice: boolean };

const newRound = (level: Level): RoundState => ({
  phase: "ready",
  hasVoice: false,
  price: level.firstPrice,
  sellerLine: null,
  playerLine: null,
  hint: null,
  trouble: null,
  reveal: null,
});

function reduce(state: RoundState, action: Action): RoundState {
  switch (action.type) {
    case "opened":
      return { ...state, hasVoice: action.hasVoice, playerLine: null, hint: null, trouble: null, reveal: null };
    case "round_started":
      return { ...state, price: action.first_price };
    case "line_started":
      return {
        ...state,
        sellerLine: { id: action.line_id, text: action.text },
        // Any reply but "Boliye?" means the player has spoken, so the suggested line is used up.
        hint: action.line_id === "nudge" ? state.hint : null,
      };
    case "heard":
      return { ...state, playerLine: action.text };
    case "state":
      return { ...state, phase: action.phase, price: action.current_price };
    case "hint":
      return { ...state, hint: { text: action.text, say: action.say } };
    case "trouble":
      return { ...state, phase: "ready", trouble: action.reason };
    case "line_ended":
    case "stop_audio":
      return state;
    case "round_ended":
      return { ...state, reveal: action.reveal };
  }
}

/** Runs rounds of a level. The mic is open only while a round is on. */
export function useRound(level: Level) {
  const [state, dispatch] = useReducer(reduce, level, newRound);
  const connection = useRef<RoundConnection | null>(null);
  const [recording] = useState(() => new Recording());

  // The recording and the server get the same frames, so the server's clip times fit the recording.
  const mic = useMic((frame) => {
    if (!connection.current) return;
    recording.add(frame);
    connection.current.sendAudio(frame);
  });

  useEffect(() => () => connection.current?.close(), []);

  async function start() {
    if (!(await mic.start())) return;
    connection.current?.close();
    recording.clear();
    const opened = openRound((message) => {
      if (message.type === "round_ended") saveStars(level.id, message.reveal.stars);
      if (message.type === "round_ended" || message.type === "trouble") {
        connection.current = null;
        mic.stop();
      }
      dispatch(message);
    });
    connection.current = opened;
    dispatch({ type: "opened", hasVoice: opened.hasVoice });
    const firstEver = level.id === 1 && parseProgress(readSaved())[level.id] === undefined;
    opened.send({ type: "start_round", level: level.id, first_ever: firstEver });
  }

  const say = (text: string) => connection.current?.send({ type: "say", text });

  return { state, mic, start, say, replay: recording.play.bind(recording) };
}
