/**
 * Stand-in for the game server. It speaks the messages in lib/protocol.ts and keeps its own clock.
 * Delete this folder once lib/connection.ts opens the real WebSocket.
 */
import { getLevel, type Level } from "@/content/levels";
import { en } from "@/content/text/en";
import { roundUp } from "@/lib/bargain";
import { rupees } from "@/lib/format";
import type {
  ClientMessage,
  HesitantMoment,
  KeyMoment,
  KeyMomentKind,
  MomentStep,
  Mood,
  Phase,
  Reveal,
  RoundConnection,
  ServerMessage,
} from "@/lib/protocol";
import { firmWords, linesFor, moodsOf, type LineId } from "./lines";
import {
  dropFor,
  FIRST_ROUND,
  HESITANT_SHARE,
  isHesitant,
  priceAfterWalkAway,
  readMove,
  RULES,
  starsFor,
  type Ask,
  type Move,
} from "./rules";

const NUDGE_AFTER_MS = 6000;
const REPLY_DELAY_MS = 700;
/** Rounds whose hesitant line can be said again. */
const finished = new Map<string, MockRound>();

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
      } else if (message.type === "say_again") {
        round = finished.get(message.id);
        if (round) round.rehearse(emit, later);
        else emit({ type: "trouble", reason: "refused" });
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
  private readonly lines: Record<LineId, string>;
  private price: number;
  /** Set once the player buys. Stars use the exact price, so the two can differ by less than one price step. */
  private paid: number | null = null;
  private phase: Phase = "seller_talking";
  private asks = 0;
  private insults = 0;
  private walked = false;
  private lastPrice = false;
  private nudged = false;
  private over = false;
  private moment: Extract<KeyMoment, { kind: KeyMomentKind }> | null = null;
  /** The hesitant ask that cost the most, with the round as it stood just before it. */
  private hesitant: { moment: HesitantMoment; price: number; asks: number } | null = null;
  /** The other half of a hesitant ask, earned if the next ask is the same one said firmly. */
  private owed: { ask: Ask; amount: number | null; drop: number; text: string } | null = null;
  /** Set while the player says a hesitant line again: whether they were firm this time. */
  private rehearsal: { firm: boolean } | null = null;
  private lastSellerLine = "";

  constructor(
    private readonly level: Level,
    private readonly firstEver: boolean,
    private emit: (message: ServerMessage) => void,
    private later: (run: () => void, ms: number) => void,
  ) {
    this.mood = firstEver ? "cheerful" : pick(moodsOf(level.id));
    this.lines = linesFor(level.id, this.mood);
    this.rules = firstEver ? FIRST_ROUND : RULES[this.mood];
    const share = pick([0.56, 0.58, 0.6, 0.63, 0.65]);
    this.secret = firstEver ? 50 : Math.round(level.firstPrice * (level.goesUp ? 1.8 - share : share));
    this.price = level.firstPrice;

    emit({ type: "round_started", item: en.sellers[level.seller].item, first_price: level.firstPrice, leave: "Rehne do" });
    this.speak("greeting", () => {
      if (firstEver) emit({ type: "hint", kind: "try", say: "Bhaiya, 40 mein do." });
    });
  }

  receive(message: ClientMessage) {
    if (this.over || this.paid !== null) return;
    if (message.type === "buy") return this.sell(message.price);
    if (message.type !== "say") return;
    const { text } = message;
    const choosing = this.phase === "choice";
    this.emit({ type: "heard", text });
    this.enter("player_talking");
    this.later(() => (choosing ? this.choose(text) : this.answer(text, readMove(text))), REPLY_DELAY_MS);
  }

  /** Goes back to just before the hesitant line, so the player can say it again. */
  rehearse(emit: typeof this.emit, later: typeof this.later) {
    if (!this.hesitant) return;
    Object.assign(this, { emit, later, over: false, paid: null, owed: null, rehearsal: { firm: false } });
    this.price = this.hesitant.price;
    this.asks = this.hesitant.asks;
    this.lastPrice = false;
    this.enter("waiting");
  }

  /** The seller has let the player go: leave, or keep talking at the same price. */
  private choose(text: string) {
    const { kind } = readMove(text);
    if (kind === "accept") return this.agree();
    if (kind === "walk_away" || REFUSAL.test(text)) return this.end("left");
    this.speak("go_back");
  }

  private answer(text: string, move: Move) {
    if (move.kind === "unclear") return this.speak("unclear");
    if (move.kind === "walk_away") return this.walkAway(text);
    if (move.kind === "accept") return this.agree();

    const { ask, amount } = move;
    if (amount !== null && this.suits(amount, this.price)) return this.agree();
    if (amount !== null && this.isInsult(amount)) return this.takeOffence(text);
    if (this.lastPrice) return this.speak("last_price");

    const firm = !isHesitant(text);
    if (this.rehearsal) this.rehearsal.firm = firm;
    const { owed } = this;
    this.owed = null;
    if (firm && owed && owed.ask === ask && owed.amount === amount) {
      this.price -= owed.drop;
      if (this.hesitant?.moment.steps[0].text === owed.text) this.hesitant = null;
      return this.comeDown();
    }

    if (this.asks >= this.rules.asks) {
      this.lastPrice = true;
      this.speak("last_price");
      return this.remember("asked_too_much", [this.step("you", text), this.step("seller", this.lastSellerLine)]);
    }

    const drop = dropFor(this.price, this.secret, this.asks, ask, this.rules);
    const next = this.price - (firm ? drop : drop * HESITANT_SHARE);
    if (amount !== null && this.suits(amount, next)) {
      const enough = this.round(next);
      const lower = `Would have taken ${rupees(enough)}`;
      if (amount !== enough) this.remember("overpaid", [this.step("you", text), this.step("seller", lower)]);
      this.asks += 1;
      this.price = amount;
      return this.agree();
    }

    const before = { price: this.price, asks: this.asks };
    this.asks += 1;
    this.price = next;
    this.comeDown(firm ? undefined : firmWords(this.level.id, amount));
    if (!firm && !this.rehearsal) {
      this.owed = { ask, amount, drop: drop * HESITANT_SHARE, text };
      this.regret(text, amount, before, before.price - drop);
    }
  }

  /** Says the lower price. The first round also suggests what to say next. */
  private comeDown(next = "Rehne do, bhaiya.") {
    this.speak("discount", () => {
      if (this.firstEver && !this.walked) this.emit({ type: "hint", kind: "now", say: next });
    });
  }

  /** Keeps the hesitant ask that cost the most. */
  private regret(text: string, amount: number | null, before: { price: number; asks: number }, firmPrice: number) {
    const firm = this.round(firmPrice);
    const lost = Math.abs(this.shown - (amount !== null && this.suits(amount, firm) ? amount : firm));
    if (lost <= (this.hesitant?.moment.lost ?? 0)) return;
    const you = this.step("you", text);
    this.hesitant = {
      ...before,
      moment: {
        kind: "hesitant",
        steps: [you, this.step("seller", this.lastSellerLine)],
        clip: { start_ms: 0, end_ms: you.seconds * 1000 },
        lost,
        say: firmWords(this.level.id, amount),
        again_id: crypto.randomUUID(),
      },
    };
  }

  /** Works once, and not after the last price. Then the seller lets the player go. */
  private walkAway(text: string) {
    if (this.walked || this.lastPrice) {
      return this.speak("no_deal", () => this.enter("choice"));
    }
    this.walked = true;
    this.price = priceAfterWalkAway(this.price, this.secret, this.asks > 0, this.rules);
    this.speak("callback", () => {
      if (this.firstEver) this.remindToBuy();
    });
    this.remember("walk_away_worked", [this.step("you", text), this.step("seller", this.lastSellerLine)]);
  }

  private takeOffence(text: string) {
    this.insults += 1;
    if (this.insults === 1) return this.speak("insult");
    this.speak("no_deal", () => this.end("offended"));
    this.moment = { kind: "offended", steps: [this.step("you", text), this.step("seller", this.lastSellerLine)] };
  }

  /** Words never close a deal: the seller repeats the price and waits for the button. */
  private agree() {
    this.speak("go_back", () => this.remindToBuy());
  }

  private remindToBuy() {
    this.emit({ type: "hint", kind: "buy", say: "" });
  }

  private sell(price: number) {
    if (price !== this.shown && !this.suits(price, this.shown)) return this.enter(this.phase);
    this.paid = this.shown;
    this.speak("deal", () => this.end("deal"));
  }

  private end(outcome: Reveal["outcome"]) {
    this.over = true;
    const fallback: KeyMomentKind = this.asks ? "never_walked_away" : "took_first_price";
    const usual = this.moment ?? { kind: fallback, steps: [this.step("seller", this.lastSellerLine)] };
    const hesitant = outcome === "offended" ? undefined : this.hesitant?.moment;
    if (hesitant) finished.set(hesitant.again_id, this);
    this.emit({
      type: "round_ended",
      reveal: {
        outcome,
        first_price: this.level.firstPrice,
        secret_price: this.secret,
        final_price: this.paid,
        mood: this.mood,
        stars: this.paid === null ? 0 : starsFor(this.level.firstPrice, this.secret, this.price),
        key_moment: hesitant ?? usual,
      },
    });
  }

  /** Mistakes explain a round better than a walk-away that worked, so they replace it. */
  private remember(kind: KeyMomentKind, steps: MomentStep[]) {
    if (!this.moment || this.moment.kind === "walk_away_worked") this.moment = { kind, steps };
  }

  private get shown() {
    return this.paid ?? this.round(this.price);
  }

  /** Rounds in the seller's favour. */
  private round(price: number) {
    const { goesUp, priceStep } = this.level;
    return goesUp ? -roundUp(-price, priceStep) : roundUp(price, priceStep);
  }

  /** Whether the seller does at least as well with the player's number as with their own. */
  private suits(amount: number, price: number) {
    return this.level.goesUp ? amount <= price : amount >= price;
  }

  private isInsult(amount: number) {
    return this.level.goesUp ? amount > this.secret * 1.5 : amount < this.secret / 2;
  }

  private step(who: "you" | "seller", text: string): MomentStep {
    return { who, text, seconds: speakingMs(text) / 1000 };
  }

  private speak(id: LineId, then?: () => void) {
    const text = this.lines[id].replace("{PRICE}", this.shown.toLocaleString("en-IN"));
    if (id !== "deal") this.lastSellerLine = text;
    this.emit({ type: "line_started", line_id: id, text });
    this.enter("seller_talking");
    this.later(() => {
      if (this.rehearsal) {
        this.over = true;
        return this.emit({ type: "say_again_ended", firm: this.rehearsal.firm, price: this.shown });
      }
      this.enter("waiting");
      then?.();
      if (this.phase === "waiting" && !this.over && !this.nudged) this.later(() => this.nudge(), NUDGE_AFTER_MS);
    }, speakingMs(text));
  }

  private nudge() {
    this.nudged = true;
    this.speak("nudge", () => {
      if (!this.firstEver) this.emit({ type: "hint", kind: "could", say: "Thoda zyada hai, bhaiya." });
    });
  }

  private enter(phase: Phase) {
    this.phase = phase;
    this.emit({ type: "state", current_price: this.shown, phase });
  }
}
