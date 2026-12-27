/**
 * Messages between the browser and the game server, as listed in ARCHITECTURE.md section 7.
 * Audio travels beside them as binary frames: the mic at 16 kHz and the seller at 24 kHz, both mono PCM16.
 * Seller lines and lines for the player to say come in the language of the round.
 * The `say` and `heard` messages exist only for the stand-in seller, which can't hear or speak.
 */
import type { LanguageCode } from "@/content/languages";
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

export type HintKind = "try" | "now" | "could" | "buy";

export interface MomentStep {
  who: "you" | "seller";
  text: string;
  seconds: number;
}

interface Moment {
  steps: MomentStep[];
  /** Part of the player's recording to replay, counted from the first mic frame of the round. */
  clip?: { start_ms: number; end_ms: number };
}

/** An ask that sounded unsure, so the seller came down less than they would have. */
export interface HesitantMoment extends Moment {
  kind: "hesitant";
  /** Rupees more that the same ask would have won if said firmly. */
  lost: number;
  /** The same ask in firm, polite words, for the player to say aloud. */
  say: string;
  /** Lets the player say it again, for a while after the round. */
  again_id: string;
}

export type KeyMoment = (Moment & { kind: KeyMomentKind }) | HesitantMoment;

/** The secret price is below the first one, except at levels that go up. */
export interface Reveal {
  outcome: "deal" | "left" | "offended";
  first_price: number;
  secret_price: number;
  /** Null when the round ended without a deal. */
  final_price: number | null;
  mood: Mood;
  stars: number;
  key_moment: KeyMoment;
}

export type ClientMessage =
  /** The seller speaks `language`. "Say it again" keeps it. */
  | { type: "start_round"; level: LevelId; first_ever: boolean; language: LanguageCode }
  /** Opens a connection instead of `start_round`: the seller hears a hesitant line said again. */
  | { type: "say_again"; id: string }
  /** The only way to close a deal. If the seller has just given in further, the player gets the better price. */
  | { type: "buy"; price: number }
  | { type: "say"; text: string }
  | { type: "playback_done"; line_id: string };

export type ServerMessage =
  /** `leave` is what to say to walk away for good. */
  | { type: "round_started"; item: string; first_price: number; leave: string }
  | { type: "line_started"; line_id: string; text: string }
  | { type: "line_ended"; line_id: string }
  | { type: "stop_audio" }
  | { type: "heard"; text: string }
  | { type: "state"; current_price: number; phase: Phase }
  /** `say` is a line to try, or empty for "buy". The words around it are in content/text. */
  | { type: "hint"; kind: HintKind; say: string }
  | { type: "trouble"; reason: Trouble }
  | { type: "round_ended"; reveal: Reveal }
  /** Ends a `say_again` connection. Never changes the stars or the result. */
  | { type: "say_again_ended"; firm: boolean; price: number };

/** The browser raises "unreachable" when the server never answers, and "refused" when it turns down the request. */
export type Trouble = "crowded" | "lost" | "unreachable" | "refused";

export interface RoundConnection {
  /** False for the stand-in seller, which can neither hear nor speak. */
  hasVoice: boolean;
  send: (message: ClientMessage) => void;
  /** One 100 ms frame from the mic. */
  sendAudio: (frame: Int16Array<ArrayBuffer>) => void;
  close: () => void;
}

/** Whether this message ends its connection. */
export const isLast = ({ type }: ServerMessage) =>
  type === "round_ended" || type === "say_again_ended" || type === "trouble";
