/** Price rules from ARCHITECTURE.md section 5. Only what the player says moves the price. Kept here so the screens can be played before the server exists. */
import { STAR_MARKS } from "@/lib/bargain";
import type { Mood } from "@/lib/protocol";

export interface MoodRules {
  offer: number;
  reason: number;
  asks: number;
  walkAway: number;
}

export const FIRST_ROUND: MoodRules = { offer: 1.25, reason: 1.25, asks: 3, walkAway: 0.6 };

export const RULES: Record<Mood, MoodRules> = {
  cheerful: { offer: 1.25, reason: 1.25, asks: 3, walkAway: 0.5 },
  hurried: { offer: 1, reason: 0.4, asks: 1, walkAway: 0.7 },
  grumpy: { offer: 0.2, reason: 1, asks: 2, walkAway: 0.7 },
};

const ASK_SHARE = [0.4, 0.25, 0.1];

export type Ask = "offer" | "reason" | "both";

/** What a firm ask takes off the price. A hesitant one earns HESITANT_SHARE of it. */
export function dropFor(price: number, secret: number, asksSoFar: number, ask: Ask, rules: MoodRules) {
  const effect = ask === "both" ? (rules.offer + rules.reason) / 2 : rules[ask];
  return (price - secret) * ASK_SHARE[asksSoFar] * effect;
}

export const HESITANT_SHARE = 0.5;

export function priceAfterWalkAway(price: number, secret: number, asked: boolean, rules: MoodRules) {
  return price - (price - secret) * rules.walkAway * (asked ? 1 : 0.5);
}

export function starsFor(first: number, secret: number, final: number) {
  // Whole thousandths of a rupee, so exactly reaching a mark always counts.
  const won = Math.round((first - final) * 1000);
  const possible = Math.round((first - secret) * 1000);
  if (won * possible <= 0) return 0;
  return 1 + STAR_MARKS.filter((mark) => Math.abs(won) * 100 >= Math.abs(possible) * mark).length;
}

const WALK_AWAY = /रहने (दो|दीजिए)|जाने दो|छोड़ो|नहीं चाहिए|re?hne? (do|dijiye|dijie)|ja+ne do|chh?od+o|nahi+n? chahiye|leave it|forget it/i;
const ACCEPT = /ठीक है|पक्का|the+k hai|thik hai|\b(pakka|done|deal|ok|okay)\b/i;
/** Doubt in the words themselves. Polite words and plain questions about the price don't count. */
const HESITANT = /हो सकता|हो पाएगा|हो जाएगा क्या|कर देते|कोई बात नहीं|शायद|सॉरी|ho sakta|ho pa+yega|ho jayega kya|kar dete|koi baat nahi|sha+yad|\b(sorry|maybe|possible|if you can)\b/i;
export const isHesitant = (text: string) => HESITANT.test(text);

const REASON = /थोड़ा कम|thoda kam|क्योंकि|महंगा|महँगा|दूसरी|kyu?nki|mehe?nga|mahanga|zyada|jyada|dusr[ie]|budget|student|because|expensive|costly|too much|other shop|next shop|quality|daily|regular/i;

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
