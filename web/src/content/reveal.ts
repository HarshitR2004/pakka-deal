import type { KeyMomentKind, Mood } from "@/lib/protocol";

export const MOODS: Record<Mood, { name: string; heard: string; tactic: string }> = {
  cheerful: {
    name: "Cheerful",
    heard: "Jokes and a relaxed pace",
    tactic: "Keep talking: an offer, then a reason, then walk away.",
  },
  hurried: {
    name: "Hurried",
    heard: "Fast, short lines",
    tactic: "Make one clear offer, then walk away. Asking twice ends the discounts.",
  },
  grumpy: {
    name: "Grumpy",
    heard: "Blunt words and complaints",
    tactic: "Give a reason before you name a price, then walk away.",
  },
};

export const KEY_MOMENTS: Record<KeyMomentKind, { title: string; reason: string }> = {
  walk_away_worked: {
    title: "Walking away worked",
    reason: "You showed you could live without it, so the seller called you back with a lower price.",
  },
  asked_too_much: {
    title: "You asked once too often",
    reason: "The seller ran out of patience and fixed the last price. After that, walking away doesn't help.",
  },
  overpaid: {
    title: "You offered more than you had to",
    reason: "The seller was ready to go lower than your offer, so they took it at once.",
  },
  never_walked_away: {
    title: "You never walked away",
    reason: "The price was still moving. Saying “rehne do” would have brought it down again.",
  },
  took_first_price: {
    title: "You took the first price",
    reason: "The first price is only where the talking starts. Even a small offer brings it down.",
  },
  offended: {
    title: "The seller took offence",
    reason: "Two offers were far below what the item is worth, so the seller ended the deal.",
  },
};
