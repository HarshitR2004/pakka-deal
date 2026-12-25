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
import { CALLBACK, DEAL, GREETINGS, LINES, NUDGE, WALK_AWAY_LINE } from "./lines";
import { FIRST_ROUND, priceAfterAsk, priceAfterSilence, readMove, RULES, starsFor, type Move } from "./rules";

const NUDGE_AFTER_MS = 6000;
const REPLY_DELAY_MS = 700;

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
  private longPauses = 0;
  private walked = false;
  private lastPrice = false;
  private nudged = false;
  private over = false;
  private walkedAt = 0;
  private walkLine = WALK_AWAY_LINE;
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
    switch (message.type) {
      case "say":
        return this.hear(message.text, readMove(message.text));
      case "walk_away_tapped":
        return this.hear(WALK_AWAY_LINE, { kind: "walk_away" });
      case "accept_tapped":
        return this.hear("Pakka!", { kind: "accept" });
      case "choice":
        if (message.pick === "leave") return this.end("left", null);
        return this.speak("back", LINES[this.mood].too_soon);
    }
  }

  private hear(text: string, move: Move) {
    this.emit({ type: "heard", text });
    if (this.phase === "walked_away") return this.breakSilence(text);
    if (move.kind === "walk_away") return this.walkAway(text);

    this.enter("player_talking");
    this.later(() => this.answer(text, move), REPLY_DELAY_MS);
  }

  private answer(text: string, move: Exclude<Move, { kind: "walk_away" }>) {
    if (move.kind === "unclear") return this.speak("unclear", LINES[this.mood].unclear);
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
        this.emit({ type: "hint", text: "Now say {SAY} and stay quiet", say: "Rehne do, bhaiya." });
      }
    });
  }

  private walkAway(text: string) {
    const willCallBack = !this.walked && !this.lastPrice;
    this.walked = true;
    this.walkLine = text;
    this.walkedAt = Date.now();
    this.enter("walked_away");
    this.later(() => (willCallBack ? this.callBack() : this.enter("choice")), this.rules.callbackMs);
  }

  private callBack() {
    this.price = priceAfterSilence(this.price, this.secret, this.asks > 0, this.rules);
    this.speak("callback", CALLBACK);
    this.remember("silence_worked", [
      this.step("you", this.walkLine),
      { who: "silence", seconds: this.rules.callbackMs / 1000 },
      this.step("seller", this.lastSellerLine),
    ]);
  }

  private breakSilence(text: string) {
    this.remember("spoke_too_soon", [
      this.step("you", this.walkLine),
      { who: "silence", seconds: (Date.now() - this.walkedAt) / 1000 },
      this.step("you", text),
    ]);
    this.speak("too_soon", LINES[this.mood].too_soon);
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
    const fallback: KeyMomentKind = this.asks ? "settled_early" : "took_first_price";
    this.emit({
      type: "round_ended",
      reveal: {
        outcome,
        first_price: this.level.firstPrice,
        secret_price: this.secret,
        final_price: finalPrice === null ? null : Math.ceil(finalPrice),
        mood: this.mood,
        stars: finalPrice === null ? 0 : starsFor(this.level.firstPrice, this.secret, finalPrice),
        long_pauses: this.longPauses,
        key_moment: this.moment ?? { kind: fallback, steps: [this.step("seller", this.lastSellerLine)] },
      },
    });
  }

  /** Mistakes explain a round better than a silence that worked, so they replace it. */
  private remember(kind: KeyMomentKind, steps: MomentStep[]) {
    if (!this.moment || this.moment.kind === "silence_worked") this.moment = { kind, steps };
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
      if (!this.over && !this.nudged) this.later(() => this.nudge(), NUDGE_AFTER_MS);
    }, speakingMs(text));
  }

  private nudge() {
    this.nudged = true;
    this.longPauses += 1;
    this.speak("nudge", NUDGE, () => {
      if (!this.firstEver) this.emit({ type: "hint", text: "You could say: {SAY}", say: "Thoda zyada hai, bhaiya." });
    });
  }

  private enter(phase: Phase) {
    this.phase = phase;
    this.emit({ type: "state", current_price: Math.ceil(this.price), phase });
  }
}
