import type { KeyMomentKind, Mood } from "@/lib/protocol";

export const MOODS: Record<Mood, { name: string; heard: string; tactic: string }> = {
  cheerful: {
    name: "Cheerful",
    heard: "Jokes and a relaxed pace",
    tactic: "Keep talking: an offer, then a reason, then silence.",
  },
  hurried: {
    name: "Hurried",
    heard: "Fast, short lines",
    tactic: "Make one clear offer, then go silent. Asking twice ends the discounts.",
  },
  grumpy: {
    name: "Grumpy",
    heard: "Blunt words and complaints",
    tactic: "Give a reason before you name a price, then go silent.",
  },
};

export const KEY_MOMENTS: Record<KeyMomentKind, { title: string; reason: string }> = {
  silence_worked: {
    title: "Your silence worked",
    reason: "You walked away and stayed quiet, so the seller called you back with a lower price.",
  },
  spoke_too_soon: {
    title: "You spoke too soon",
    reason: "The seller was about to call you back. Speaking first told them you still wanted it.",
  },
  asked_too_much: {
    title: "You asked once too often",
    reason: "The seller ran out of patience and fixed the last price. After that, silence stops working.",
  },
  overpaid: {
    title: "You offered more than you had to",
    reason: "The seller was ready to go lower than your offer, so they took it at once.",
  },
  settled_early: {
    title: "You stopped before the silence",
    reason: "The price was still moving. Walking away and staying quiet would have brought it down again.",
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
