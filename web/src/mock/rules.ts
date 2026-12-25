/** Price rules from ARCHITECTURE.md section 5, so the screens can be played before the server exists. */
import type { Mood } from "@/lib/protocol";

export interface MoodRules {
  offer: number;
  reason: number;
  asks: number;
  silence: number;
  callbackMs: number;
}

export const FIRST_ROUND: MoodRules = { offer: 1.25, reason: 1.25, asks: 3, silence: 0.6, callbackMs: 2000 };

export const RULES: Record<Mood, MoodRules> = {
  cheerful: { offer: 1.25, reason: 1.25, asks: 3, silence: 0.5, callbackMs: 2500 },
  hurried: { offer: 1, reason: 0.4, asks: 1, silence: 0.7, callbackMs: 2000 },
  grumpy: { offer: 0.2, reason: 1, asks: 2, silence: 0.7, callbackMs: 4000 },
};

const ASK_SHARE = [0.4, 0.25, 0.1];

export type Ask = "offer" | "reason" | "both";

export function priceAfterAsk(price: number, secret: number, asksSoFar: number, ask: Ask, rules: MoodRules) {
  const effect = ask === "both" ? (rules.offer + rules.reason) / 2 : rules[ask];
  return price - (price - secret) * ASK_SHARE[asksSoFar] * effect;
}

export function priceAfterSilence(price: number, secret: number, asked: boolean, rules: MoodRules) {
  return price - (price - secret) * rules.silence * (asked ? 1 : 0.5);
}

export function starsFor(first: number, secret: number, final: number) {
  // Whole thousandths of a rupee, so exactly 80% always counts.
  const won = Math.round((first - final) * 1000);
  const possible = Math.round((first - secret) * 1000);
  if (won <= 0) return 0;
  if (won * 100 >= possible * 80) return 3;
  return won * 100 >= possible * 60 ? 2 : 1;
}

const WALK_AWAY = /रहने (दो|दीजिए)|जाने दो|छोड़ो|नहीं चाहिए|re?hne? (do|dijiye|dijie)|ja+ne do|chh?od+o|nahi+n? chahiye|leave it|forget it/i;
const ACCEPT = /ठीक है|पक्का|the+k hai|thik hai|\b(pakka|done|deal|ok|okay)\b/i;
const REASON = /क्योंकि|महंगा|महँगा|दूसरी|kyu?nki|mehe?nga|mahanga|zyada|jyada|dusr[ie]|budget|student|because|expensive|costly|too much|other shop|next shop|quality|daily|regular/i;

export type Move =
  | { kind: "walk_away" }
  | { kind: "accept" }
  | { kind: "ask"; ask: Ask; amount: number | null }
  | { kind: "unclear" };

export function readMove(text: string): Move {
  const digits = text.replace(/,/g, "").match(/\d+/);
  const amount = digits ? Number(digits[0]) : null;
  const hasReason = REASON.test(text);
  if (amount !== null) return { kind: "ask", ask: hasReason ? "both" : "offer", amount };
  if (WALK_AWAY.test(text)) return { kind: "walk_away" };
  if (hasReason) return { kind: "ask", ask: "reason", amount };
  return ACCEPT.test(text) ? { kind: "accept" } : { kind: "unclear" };
}
