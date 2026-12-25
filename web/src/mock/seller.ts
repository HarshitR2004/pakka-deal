/**
 * Stand-in for the game server. It speaks the messages in lib/protocol.ts and keeps its own clock.
 * Delete this folder once lib/connection.ts opens the real WebSocket.
 */
import { getLevel, type Level } from "@/content/levels";
import { rupees } from "@/lib/format";
import type {
  ClientMessage,
  KeyMomentKind,
  MomentStep,
  Mood,
  Phase,
  Reveal,
  RoundConnection,
  ServerMessage,
} from "@/lib/protocol";
import { CALLBACK, DEAL, GREETINGS, LINES, NUDGE } from "./lines";
import { FIRST_ROUND, priceAfterAsk, priceAfterWalkAway, readMove, RULES, starsFor, type Move } from "./rules";

const NUDGE_AFTER_MS = 6000;
const REPLY_DELAY_MS = 700;
const REFUSAL = /नहीं|\b(nahi+n?|no|leave)\b/i;

const pick = <T,>(options: T[]) => options[Math.floor(Math.random() * options.length)];

const speakingMs = (text: string) => 900 + text.length * 45;

export function openMockRound(emit: (message: ServerMessage) => void): RoundConnection {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let round: MockRound | undefined;

  const later = (run: () => void, ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(run, ms);
  };

  return {
    hasVoice: false,
    send(message) {
      if (message.type === "start_round") {
        const level = getLevel(message.level);
        if (level) round = new MockRound(level, message.first_ever, emit, later);
      } else {
        round?.receive(message);
      }
    },
    sendAudio: () => {},
    close: () => clearTimeout(timer),
  };
}

class MockRound {
  private readonly mood: Mood;
  private readonly secret: number;
  private readonly rules;
  private price: number;
  private phase: Phase = "seller_talking";
  private asks = 0;
  private insults = 0;
  private walked = false;
  private lastPrice = false;
  private nudged = false;
  private over = false;
  private moment: Reveal["key_moment"] | null = null;
  private lastSellerLine = "";

  constructor(
    private readonly level: Level,
    private readonly firstEver: boolean,
    private readonly emit: (message: ServerMessage) => void,
    private readonly later: (run: () => void, ms: number) => void,
  ) {
    this.mood = firstEver ? "cheerful" : pick<Mood>(level.id === 1 ? ["cheerful", "hurried"] : ["cheerful", "hurried", "grumpy"]);
    this.rules = firstEver ? FIRST_ROUND : RULES[this.mood];
    this.secret = firstEver ? 50 : Math.round(level.firstPrice * pick([0.56, 0.58, 0.6, 0.63, 0.65]));
    this.price = level.firstPrice;

    emit({ type: "round_started", item: level.item, first_price: level.firstPrice });
    this.speak("greeting", GREETINGS[level.id][this.mood], () => {
      if (firstEver) emit({ type: "hint", text: "Try: {SAY}", say: "Bhaiya, 40 mein do." });
    });
  }

  receive(message: ClientMessage) {
    if (this.over) return;
    if (message.type !== "say") return;
    const { text } = message;
    const choosing = this.phase === "choice";
    this.emit({ type: "heard", text });
    this.enter("player_talking");
    this.later(() => (choosing ? this.choose(text) : this.answer(text, readMove(text))), REPLY_DELAY_MS);
  }

  /** The seller has let the player go: take the price, leave, or keep talking at the same price. */
  private choose(text: string) {
    const { kind } = readMove(text);
    if (kind === "accept") return this.deal(this.price);
    if (kind === "walk_away" || REFUSAL.test(text)) return this.end("left", null);
    this.speak("go_back", LINES[this.mood].go_back);
  }

  private answer(text: string, move: Move) {
    if (move.kind === "unclear") return this.speak("unclear", LINES[this.mood].unclear);
    if (move.kind === "walk_away") return this.walkAway(text);
    if (move.kind === "accept") return this.deal(this.price);

    const { ask, amount } = move;
    if (amount !== null && amount >= this.price) return this.deal(this.price);
    if (amount !== null && amount < this.secret / 2) return this.takeOffence(text);
    if (this.lastPrice) return this.speak("last_price", LINES[this.mood].last_price);

    if (this.asks >= this.rules.asks) {
      this.lastPrice = true;
      this.speak("last_price", LINES[this.mood].last_price);
      return this.remember("asked_too_much", [this.step("you", text), this.step("seller", this.lastSellerLine)]);
    }

    const next = priceAfterAsk(this.price, this.secret, this.asks, ask, this.rules);
    if (amount !== null && amount >= next) {
      const lower = `Would have taken ${rupees(Math.ceil(next))}`;
      if (amount > Math.ceil(next)) this.remember("overpaid", [this.step("you", text), this.step("seller", lower)]);
      return this.deal(amount);
    }

    this.asks += 1;
    this.price = next;
    this.speak("discount", LINES[this.mood].discount, () => {
      if (this.firstEver && !this.walked) {
        this.emit({ type: "hint", text: "Now say {SAY}", say: "Rehne do, bhaiya." });
      }
    });
  }

  /** Works once, and not after the last price. Then the seller lets the player go. */
  private walkAway(text: string) {
    if (this.walked || this.lastPrice) {
      return this.speak("no_deal", LINES[this.mood].no_deal, () => this.enter("choice"));
    }
    this.walked = true;
    this.price = priceAfterWalkAway(this.price, this.secret, this.asks > 0, this.rules);
    this.speak("callback", CALLBACK);
    this.remember("walk_away_worked", [this.step("you", text), this.step("seller", this.lastSellerLine)]);
  }

  private takeOffence(text: string) {
    this.insults += 1;
    if (this.insults === 1) return this.speak("insult", LINES[this.mood].insult);
    this.speak("no_deal", LINES[this.mood].no_deal, () => this.end("offended", null));
    this.moment = { kind: "offended", steps: [this.step("you", text), this.step("seller", this.lastSellerLine)] };
  }

  private deal(price: number) {
    this.price = price;
    this.speak("deal", DEAL, () => this.end("deal", price));
  }

  private end(outcome: Reveal["outcome"], finalPrice: number | null) {
    this.over = true;
    const fallback: KeyMomentKind = this.asks ? "never_walked_away" : "took_first_price";
    this.emit({
      type: "round_ended",
      reveal: {
        outcome,
        first_price: this.level.firstPrice,
        secret_price: this.secret,
        final_price: finalPrice === null ? null : Math.ceil(finalPrice),
        mood: this.mood,
        stars: finalPrice === null ? 0 : starsFor(this.level.firstPrice, this.secret, finalPrice),
        key_moment: this.moment ?? { kind: fallback, steps: [this.step("seller", this.lastSellerLine)] },
      },
    });
  }

  /** Mistakes explain a round better than a walk-away that worked, so they replace it. */
  private remember(kind: KeyMomentKind, steps: MomentStep[]) {
    if (!this.moment || this.moment.kind === "walk_away_worked") this.moment = { kind, steps };
  }

  private step(who: "you" | "seller", text: string): MomentStep {
    return { who, text, seconds: speakingMs(text) / 1000 };
  }

  private speak(id: string, template: string, then?: () => void) {
    const text = template.replace("{PRICE}", Math.ceil(this.price).toLocaleString("en-IN"));
    if (id !== "deal") this.lastSellerLine = text;
    this.emit({ type: "line_started", line_id: id, text });
    this.enter("seller_talking");
    this.later(() => {
      this.enter("waiting");
      then?.();
      if (this.phase === "waiting" && !this.over && !this.nudged) this.later(() => this.nudge(), NUDGE_AFTER_MS);
    }, speakingMs(text));
  }

  private nudge() {
    this.nudged = true;
    this.speak("nudge", NUDGE, () => {
      if (!this.firstEver) this.emit({ type: "hint", text: "You could say: {SAY}", say: "Thoda zyada hai, bhaiya." });
    });
  }

  private enter(phase: Phase) {
    this.phase = phase;
    this.emit({ type: "state", current_price: Math.ceil(this.price), phase });
  }
}
