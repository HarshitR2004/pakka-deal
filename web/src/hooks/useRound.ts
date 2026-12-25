"use client";

import { useEffect, useReducer, useRef } from "react";
import type { Level } from "@/content/levels";
import { openRound } from "@/lib/connection";
import { parseProgress, readSaved, saveStars } from "@/lib/progress";
import type { ClientMessage, Phase, Reveal, RoundConnection, ServerMessage } from "@/lib/protocol";

export interface RoundState {
  /** "ready" is before the round starts. The rest come from the server. */
  phase: "ready" | Phase;
  hasVoice: boolean;
  price: number;
  sellerLine: { id: string; text: string } | null;
  playerLine: string | null;
  hint: { text: string; say: string } | null;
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
  reveal: null,
});

function reduce(state: RoundState, action: Action): RoundState {
  switch (action.type) {
    case "opened":
      return { ...state, hasVoice: action.hasVoice, playerLine: null, hint: null, reveal: null };
    case "round_started":
      return { ...state, price: action.first_price };
    case "line_started":
      return { ...state, sellerLine: { id: action.line_id, text: action.text } };
    case "heard":
      return { ...state, playerLine: action.text, hint: null };
    case "state":
      return { ...state, phase: action.phase, price: action.current_price };
    case "hint":
      return { ...state, hint: { text: action.text, say: action.say } };
    case "round_ended":
      return { ...state, reveal: action.reveal };
  }
}

export function useRound(level: Level) {
  const [state, dispatch] = useReducer(reduce, level, newRound);
  const connection = useRef<RoundConnection | null>(null);

  useEffect(() => () => connection.current?.close(), []);

  function start() {
    connection.current?.close();
    const opened = openRound((message) => {
      if (message.type === "round_ended") saveStars(level.id, message.reveal.stars);
      dispatch(message);
    });
    connection.current = opened;
    dispatch({ type: "opened", hasVoice: opened.hasVoice });
    const firstEver = level.id === 1 && parseProgress(readSaved())[level.id] === undefined;
    opened.send({ type: "start_round", level: level.id, first_ever: firstEver });
  }

  const send = (message: ClientMessage) => connection.current?.send(message);

  return { state, start, send };
}
