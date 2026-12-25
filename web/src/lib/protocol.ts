/**
 * Messages between the browser and the game server, as listed in ARCHITECTURE.md section 7.
 * Additions for playing by text: `say`, `accept_tapped`, `heard`, and the `text` of a seller's line.
 */
import type { LevelId } from "@/content/levels";

export type Mood = "cheerful" | "hurried" | "grumpy";

export type Phase = "seller_talking" | "waiting" | "player_talking" | "walked_away" | "choice";

export type KeyMomentKind =
  | "silence_worked"
  | "spoke_too_soon"
  | "asked_too_much"
  | "overpaid"
  | "settled_early"
  | "took_first_price"
  | "offended";

export interface MomentStep {
  who: "you" | "seller" | "silence";
  text?: string;
  seconds: number;
}

export interface Reveal {
  outcome: "deal" | "left" | "offended";
  first_price: number;
  secret_price: number;
  /** Null when the round ended without a deal. */
  final_price: number | null;
  mood: Mood;
  stars: number;
  long_pauses: number;
  key_moment: { kind: KeyMomentKind; steps: MomentStep[] };
}

export type ClientMessage =
  | { type: "start_round"; level: LevelId; first_ever: boolean }
  | { type: "say"; text: string }
  | { type: "walk_away_tapped" }
  | { type: "accept_tapped" }
  | { type: "choice"; pick: "go_back" | "leave" };

export type ServerMessage =
  | { type: "round_started"; item: string; first_price: number }
  | { type: "line_started"; line_id: string; text: string }
  | { type: "heard"; text: string }
  | { type: "state"; current_price: number; phase: Phase }
  /** `text` marks where the suggested line goes with {SAY}. */
  | { type: "hint"; text: string; say: string }
  | { type: "round_ended"; reveal: Reveal };

export interface RoundConnection {
  /** False until the server speaks and listens. The screens then lean on captions and typing. */
  hasVoice: boolean;
  send: (message: ClientMessage) => void;
  close: () => void;
}
