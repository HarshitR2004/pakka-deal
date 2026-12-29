"use client";

import { useEffect, useReducer, useRef } from "react";
import type { LanguageCode } from "@/content/languages";
import type { Level } from "@/content/levels";
import { playCoin } from "@/lib/audio/coin";
import { openRound } from "@/lib/connection";
import { parseProgress, savedStars, saveStars } from "@/lib/progress";
import { isLast } from "@/lib/protocol";
import type { HintKind, Phase, Reveal, RoundConnection, ServerMessage, Trouble } from "@/lib/protocol";
import { useMic } from "./useMic";

/** Saying a hesitant line again: not tried yet, being said, or how the seller took it. */
export type Again = "untried" | "live" | "firm" | "unsure";

export interface RoundState {
  /** "ready" is before the round starts. The rest come from the server. */
  phase: "ready" | Phase;
  hasVoice: boolean;
  price: number;
  /** The price before the seller last gave in. Null until they do. */
  was: number | null;
  /** From the end of the seller's opening line until the player buys. */
  canBuy: boolean;
  sellerLine: { id: string; text: string } | null;
  playerLine: string | null;
  hint: { kind: HintKind; say: string } | null;
  /** What to say to walk away, in the language of the round. */
  leave: string;
  trouble: Trouble | null;
  reveal: Reveal | null;
  again: Again;
}

type Action =
  | Exclude<ServerMessage, { type: "trouble" }>
  | { type: "trouble"; reason: Trouble; level: Level }
  | { type: "opened"; hasVoice: boolean }
  | { type: "buying" }
  | { type: "saying_again" }
  | { type: "left"; level: Level };

const newRound = (level: Level): RoundState => ({
  phase: "ready",
  hasVoice: false,
  price: level.firstPrice,
  was: null,
  canBuy: false,
  sellerLine: null,
  playerLine: null,
  hint: null,
  leave: "",
  trouble: null,
  reveal: null,
  again: "untried",
});

function reduce(state: RoundState, action: Action): RoundState {
  switch (action.type) {
    case "opened":
      return {
        ...state,
        hasVoice: action.hasVoice,
        canBuy: false,
        playerLine: null,
        hint: null,
        trouble: null,
        reveal: null,
        again: "untried",
      };
    case "left":
      return newRound(action.level);
    case "buying":
      return { ...state, canBuy: false, hint: null };
    case "saying_again":
      return { ...state, phase: "waiting", sellerLine: null, playerLine: null, trouble: null, again: "live" };
    case "round_started":
      return { ...state, price: action.first_price, was: null, leave: action.leave };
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
      return {
        ...state,
        phase: action.phase,
        price: action.current_price,
        was: action.current_price === state.price ? state.was : state.price,
        // Reopens after a press only if the seller carries on, not while the closing line plays.
        canBuy: state.canBuy || action.phase === "waiting" || action.current_price !== state.price,
      };
    case "hint":
      return { ...state, hint: { kind: action.kind, say: action.say } };
    case "trouble":
      // A round that broke off is over, so its price goes too. After the bill, only the line being said again is lost.
      return state.reveal
        ? { ...state, phase: "ready", trouble: action.reason, again: "untried" }
        : { ...newRound(action.level), trouble: action.reason };
    case "line_ended":
    case "stop_audio":
      return state;
    case "round_ended":
      return { ...state, reveal: action.reveal };
    case "say_again_ended":
      return { ...state, price: action.price, again: action.firm ? "firm" : "unsure" };
  }
}

/** Runs rounds of a level. The mic is open only while a round is on. */
export function useRound(level: Level, language: LanguageCode) {
  const [state, dispatch] = useReducer(reduce, level, newRound);
  const connection = useRef<RoundConnection | null>(null);
  const mic = useMic((frame) => connection.current?.sendAudio(frame));

  useEffect(() => () => connection.current?.close(), []);

  useEffect(() => {
    if (state.was !== null) playCoin();
  }, [state.was, state.price]);

  function connect() {
    const opened = openRound((message) => {
      if (message.type === "round_ended") saveStars(level.id, message.reveal.stars);
      if (isLast(message)) {
        connection.current = null;
        mic.stop();
      }
      dispatch(message.type === "trouble" ? { ...message, level } : message);
    });
    connection.current = opened;
    return opened;
  }

  async function start() {
    if (!(await mic.start())) return;
    connection.current?.close();
    const firstEver = level.id === 1 && parseProgress(savedStars.read())[level.id] === undefined;
    const opened = connect();
    dispatch({ type: "opened", hasVoice: opened.hasVoice });
    opened.send({ type: "start_round", level: level.id, first_ever: firstEver, language });
  }

  /** Walks off in the middle of a round. It doesn't count, and the same seller is ready for a new one. */
  function leave() {
    connection.current?.close();
    connection.current = null;
    mic.stop();
    dispatch({ type: "left", level });
  }

  /** After the reveal, the player says their hesitant line again and hears the seller's answer. */
  async function sayAgain(id: string) {
    if (!(await mic.start())) return;
    dispatch({ type: "saying_again" });
    connect().send({ type: "say_again", id });
  }

  function buy() {
    dispatch({ type: "buying" });
    connection.current?.send({ type: "buy", price: state.price });
  }

  const say = (text: string) => connection.current?.send({ type: "say", text });

  return { state, mic, start, leave, buy, sayAgain, say };
}
