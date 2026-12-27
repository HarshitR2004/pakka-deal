/** Everything on screen in English. {PRICE}, {SAY}, {SELLER}, {SHARE} and {WON} are filled in as it is shown. */
export const en = {
  title: ["Say your price.", "Make it pakka."],
  intro: "Practise bargaining out loud with Indian sellers, and learn which words win you a better price.",
  bargainIn: "Bargain in",
  privacy:
    "During a round, your voice is sent to Sarvam to be turned into text. The recording for your replay stays in this tab and is gone when you close it.",
  startBargaining: "Start bargaining",
  playAgain: "Play again",
  per: { month: "a month", year: "a year" },
  mic: {
    off: "Mic is off",
    asking: "Allow the mic when your browser asks",
    on: "Mic is on. Say something and watch the bars.",
    blocked: "The mic didn't open",
    check: "Check mic",
    retry: "Retry mic",
    help: "Check that a mic is connected, then open the site settings beside the address bar and set Microphone to Allow. The game is played by voice, so it needs the mic.",
  },
  howTo: "Bargain by speaking, in English. Polite is fine, but unsure costs you.",
  whenToBuy: "When you like the price, press Buy.",
  leaveStall: "Leave stall",
  yourSide: "Your side",
  callback: "अरे, सुनिए!",
  captionsOn: "Captions on",
  captionsOff: "Captions off",
  listen: "Listen to how they say it. That tells you their mood.",
  status: {
    ready: "",
    seller_talking: "The seller is talking",
    waiting: "Your turn",
    player_talking: "The seller is thinking it over",
    choice: "The seller let you go",
  },
  hints: {
    try: "Try: {SAY}",
    now: "Now say {SAY}",
    could: "You could say: {SAY}",
    buy: "Press Buy for {PRICE}",
  },
  choice: "Press Buy to take it at {PRICE}, or say {SAY} to leave.",
  buy: "Buy for {PRICE}",
  trouble: {
    crowded: "The market is crowded. Try again in a minute.",
    lost: "The line to the seller dropped. That round doesn't count, so start again.",
    refused: "This seller isn't in the market today. Pick another stall.",
    unreachable: "The seller hasn't opened shop. Check that the game server is running, then try again.",
  },
  /** By stars won, from 0 to 3. */
  wins: ["You paid the full price", "You got a discount", "You bargained well", "You nailed the bargain"],
  offended: "The seller sent you off",
  left: "You left without a deal",
  stamps: { deal: "पक्का", noDeal: "रद्द" },
  firstPrice: "First price",
  youPaid: "You paid",
  secretPrice: "Secret price",
  nothing: "Nothing",
  starMarks: ["2 stars", "3 stars"],
  starsWon: "{WON} of 3 stars",
  wonShare: "You won {SHARE}% of the discount you could have had.",
  nearMiss: "{PRICE} less would have been 3 stars.",
  tryAgain: "Try again",
  next: "Next: {SELLER}",
  back: "Back to the bazaar",
  you: "You",
  seller: "Seller",
  replay: "Replay the moment",
  replaying: "Replaying…",
  moments: {
    hesitant: {
      title: "You asked like you were sorry",
      reason:
        "The seller heard the doubt and held back. The same ask, said firmly, would have got you {PRICE} more off.",
    },
    walk_away_worked: {
      title: "Walking away worked",
      reason: "You showed you could live without it, so the seller called you back with a lower price.",
    },
    asked_too_much: {
      title: "You asked once too often",
      reason:
        "The seller ran out of patience and fixed the last price. After that, walking away doesn't help.",
    },
    overpaid: {
      title: "You offered more than you had to",
      reason: "The seller was ready to go lower than your offer, so they took it at once.",
    },
    never_walked_away: {
      title: "You never walked away",
      reason: "The price was still moving. Walking away would have brought it down again.",
    },
    took_first_price: {
      title: "You took the first price",
      reason: "The first price is only where the talking starts. Even a small offer brings it down.",
    },
    offended: {
      title: "The seller took offence",
      reason: "Two offers were far below a fair price, so the seller ended the deal.",
    },
  },
  moods: {
    cheerful: {
      name: "Cheerful seller",
      clue: "What gave it away: jokes and a relaxed pace.",
      tactic: "Keep talking: an offer, then a reason, then walk away.",
    },
    hurried: {
      name: "Hurried seller",
      clue: "What gave it away: fast, short lines.",
      tactic: "Make one clear offer, then walk away. Asking twice ends the discounts.",
    },
    grumpy: {
      name: "Grumpy seller",
      clue: "What gave it away: blunt words and complaints.",
      tactic: "Give a reason before you name a price, then walk away.",
    },
  },
  again: {
    title: "Now say it like you mean it:",
    button: "Say it again",
    firm: "This time you meant it. In that moment, the seller would have come down to {PRICE}.",
    unsure: "Not quite. Say it just as it's written, like you mean it.",
    lost: "The seller didn't hear you. Try once more.",
    refused: "The seller has packed up, so you can't say this one again.",
  },
  /** `sign` is the shop name painted above the awning. */
  sellers: {
    sabzi: {
      title: "Sabzi seller",
      sign: "ताज़ी सब्ज़ी",
      teaches: "Name a price, then walk away",
      story: "Guests are coming for dinner and the dal still needs its tomatoes.",
      item: "Tomatoes, 1 kg",
    },
    jacket: {
      title: "Jacket seller",
      sign: "फ़ैशन जैकेट",
      teaches: "Hear the mood, then choose what to say",
      story: "Your Manali bus leaves tonight and you own nothing warmer than a hoodie.",
      item: "Winter jacket",
    },
    auto: {
      title: "Auto driver",
      sign: "ऑटो स्टैंड",
      teaches: "Say one clear thing, fast",
      story: "Your train leaves in forty minutes and the meter, of course, is broken.",
      item: "Ride to the station",
    },
    mobile: {
      title: "Mobile shop",
      sign: "मोबाइल घर",
      teaches: "Give specific reasons",
      story: "Your screen gave up this morning and a new phone is out of the question.",
      item: "Second-hand phone",
    },
    landlord: {
      title: "Landlord",
      sign: "किराये का मकान",
      teaches: "Stay calm when the number is big",
      story: "The flat is ten minutes from work and the balcony gets the morning sun.",
      item: "Monthly rent",
    },
    hr: {
      title: "HR manager",
      sign: "एच आर ऑफ़िस",
      teaches: "Ask for more instead of less",
      story: "They want you. Now they have named a number.",
      item: "Salary offer",
    },
  },
  /** What replaces the words above at a stall where they don't fit. */
  own: {
    landlord: {
      whenToBuy: "When you like the rent, press Rent.",
      hints: { buy: "Press Rent for {PRICE}" },
      choice: "Press Rent to take it at {PRICE} a month, or say {SAY} to leave.",
      buy: "Rent for {PRICE} a month",
    },
    hr: {
      whenToBuy: "When you like the offer, press Accept.",
      leaveStall: "Leave the interview",
      status: {
        seller_talking: "The manager is talking",
        player_talking: "The manager is thinking it over",
        choice: "The manager let you go",
      },
      hints: { buy: "Press Accept for {PRICE}" },
      choice: "Press Accept to take {PRICE} a year, or say {SAY} to leave.",
      buy: "Accept {PRICE} a year",
      trouble: {
        lost: "The line to the manager dropped. That round doesn't count, so start again.",
        refused: "The manager isn't in the office today. Pick another stall.",
        unreachable: "The manager hasn't come in yet. Check that the game server is running, then try again.",
      },
      wins: ["You took the first offer", "You got a raise", "You negotiated well", "You nailed the negotiation"],
      offended: "The manager ended the talk",
      left: "You left without the job",
      firstPrice: "First offer",
      youPaid: "You got",
      secretPrice: "Secret limit",
      wonShare: "You won {SHARE}% of the raise you could have had.",
      nearMiss: "{PRICE} more would have been 3 stars.",
      seller: "Manager",
      moments: {
        hesitant: {
          reason:
            "The manager heard the doubt and held back. The same ask, said firmly, would have got you {PRICE} more.",
        },
        walk_away_worked: {
          reason: "You showed you could live without the job, so the manager called you back with a better offer.",
        },
        asked_too_much: {
          reason: "The manager ran out of patience and fixed the last offer. After that, walking away doesn't help.",
        },
        overpaid: {
          title: "You asked for less than you could have",
          reason: "The manager was ready to go higher than your number, so they took it at once.",
        },
        never_walked_away: {
          reason: "The offer was still moving. Walking away would have brought it up again.",
        },
        took_first_price: {
          title: "You took the first offer",
          reason: "The first offer is only where the talking starts. Even a small ask brings it up.",
        },
        offended: {
          title: "The manager took offence",
          reason: "Two asks were far above a fair salary, so the manager ended the talk.",
        },
      },
      moods: {
        cheerful: {
          name: "Cheerful manager",
          tactic: "Keep talking: a number, then a reason, then walk away.",
        },
        hurried: {
          name: "Hurried manager",
          tactic: "Name one clear number, then walk away. Asking twice ends the raises.",
        },
        grumpy: {
          name: "Grumpy manager",
          tactic: "Give a reason before you name a number, then walk away.",
        },
      },
      again: {
        firm: "This time you meant it. In that moment, the manager would have gone up to {PRICE}.",
        lost: "The manager didn't hear you. Try once more.",
        refused: "The manager has left for the day, so you can't say this one again.",
      },
    },
  },
};

export type Text = typeof en;
