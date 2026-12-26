/**
 * Messages between the browser and the game server, as listed in ARCHITECTURE.md section 7.
 * Audio travels beside them as binary frames: the mic at 16 kHz and the seller at 24 kHz, both mono PCM16.
 * `say` and `heard` exist only for the stand-in seller, which can't hear or speak.
 */
import type { LevelId } from "@/content/levels";

export type Mood = "cheerful" | "hurried" | "grumpy";

export type Phase = "seller_talking" | "waiting" | "player_talking" | "choice";

export type KeyMomentKind =
  | "walk_away_worked"
  | "asked_too_much"
  | "overpaid"
  | "never_walked_away"
  | "took_first_price"
  | "offended";

export interface MomentStep {
  who: "you" | "seller";
  text: string;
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
  key_moment: {
    kind: KeyMomentKind;
    steps: MomentStep[];
    /** Part of the player's recording to replay, counted from the first mic frame of the round. */
    clip?: { start_ms: number; end_ms: number };
  };
}

export type ClientMessage =
  | { type: "start_round"; level: LevelId; first_ever: boolean }
  | { type: "say"; text: string }
  | { type: "playback_done"; line_id: string };

export type ServerMessage =
  | { type: "round_started"; item: string; first_price: number }
  | { type: "line_started"; line_id: string; text: string }
  | { type: "line_ended"; line_id: string }
  | { type: "stop_audio" }
  | { type: "heard"; text: string }
  | { type: "state"; current_price: number; phase: Phase }
  /** `text` marks where the suggested line goes with {SAY}. */
  | { type: "hint"; text: string; say: string }
  | { type: "trouble"; reason: Trouble }
  | { type: "round_ended"; reveal: Reveal };

/** "unreachable" is raised by the browser itself, when the server never answers. */
export type Trouble = "crowded" | "lost" | "unreachable";

export interface RoundConnection {
  /** False for the stand-in seller, which can neither hear nor speak. */
  hasVoice: boolean;
  send: (message: ClientMessage) => void;
  /** One 100 ms frame from the mic. */
  sendAudio: (frame: Int16Array<ArrayBuffer>) => void;
  close: () => void;
}
