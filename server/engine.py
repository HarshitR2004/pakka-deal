"""Price rules from ARCHITECTURE.md section 5. No AI and no clock: the same moves always give the same result."""

from dataclasses import dataclass, field
from fractions import Fraction
from math import ceil, floor


@dataclass(frozen=True)
class Move:
    """What the player said, as read by the rules or the judge in moves.py."""

    kind: str  # offer, reason, both, walk_away, accept, refuse, small_talk or unclear
    amount: int | None = None
    strength: int | None = None
    reason_type: str | None = None
    repeated: bool = False
    hesitant: bool = False  # asked as if it might be refused; judged from the words only
    tone: str | None = None  # "rude" (insults the seller) or "frustrated", also from the words only


@dataclass(frozen=True)
class MoodRules:
    """Percentages, except `asks`: how many offers and reasons the seller hears before the last price."""

    offer: int
    reason: int
    asks: int
    walk_away: int


FIRST_ROUND = MoodRules(offer=125, reason=125, asks=3, walk_away=60)

RULES = {
    "cheerful": MoodRules(offer=125, reason=125, asks=3, walk_away=50),
    "hurried": MoodRules(offer=100, reason=40, asks=1, walk_away=70),
    "grumpy": MoodRules(offer=20, reason=100, asks=2, walk_away=70),
}

ASK_SHARE = (40, 25, 10)
STRENGTH = {1: 50, 2: 75, 3: 100}


@dataclass(frozen=True)
class Result:
    reaction: str
    price: int  # as shown and spoken, rounded up
    outcome: str | None = None  # deal, left or offended once the round is over


@dataclass
class HesitantAsk:
    """An ask that earned half its drop. Asking the same thing again without hesitating earns the rest."""

    move: Move
    rest: Fraction
    got: int  # the shown price after the ask
    if_firm: int  # the shown price a firm one would have given
    repaired: bool = False

    @property
    def lost(self) -> int:
        return 0 if self.repaired else abs(self.got - self.if_firm)

    def same_ask(self, move: Move) -> bool:
        if move.hesitant or move.kind not in ("offer", "reason", "both"):
            return False
        if self.move.amount is not None:
            return move.amount == self.move.amount
        # "Thoda kam kar dijiye" repeats any ask that named no price.
        return move.reason_type == self.move.reason_type or (move.kind == "reason" and move.reason_type == "other")


def stars_for(first: int, secret: int, final: Fraction | int) -> int:
    won = Fraction(first - final, first - secret)
    if won <= 0:
        return 0
    return 3 if won >= Fraction(80, 100) else 2 if won >= Fraction(60, 100) else 1


@dataclass
class Round:
    first: int
    secret: int
    rules: MoodRules
    step: int = 1  # shown and spoken prices are rounded to this, in the seller's favour; stars use the exact price
    up: bool = False  # a salary: the player wants more, so every rule below runs the other way
    price: Fraction = field(init=False)
    agreed: int | None = None  # an offer of the player's that the seller took: the price shown is never above it again
    asks: int = 0
    lost_ask: bool = False  # the seller hears one ask fewer after an insult, once a round
    best_offer: int | None = None
    reasons: list[str] = field(default_factory=list)
    insults: int = 0
    walked: bool = False
    last_price: bool = False
    choosing: bool = False
    outcome: str | None = None
    key_moment: str | None = None
    paid: int | None = None
    would_have_taken: int | None = None
    hesitant_asks: list[HesitantAsk] = field(default_factory=list)
    waiting: HesitantAsk | None = None  # can still be repaired: the price has not moved since

    def __post_init__(self):
        self.price = Fraction(self.first)

    @property
    def stars(self) -> int:
        return stars_for(self.first, self.secret, self.price) if self.outcome == "deal" else 0

    @property
    def shown(self) -> int:
        if self.paid is not None:
            return self.paid
        price = self._round_up(self.price)
        return price if self.agreed is None else self._kinder(price, self.agreed)

    def leave(self) -> None:
        self._end("left", "let_go")

    def buy(self) -> Result:
        """The only way to a deal: the player presses the button, at the price shown."""
        if self.outcome:
            raise ValueError("The round is over")
        if self.would_have_taken is not None and self._beats(self.shown, self.would_have_taken):
            self._remember("overpaid")
        self.paid = self.shown
        return self._end("deal", "accept")

    def play(self, move: Move) -> Result:
        if self.outcome:
            raise ValueError("The round is over")
        result = self._play(move)
        if move.tone == "rude" and not self.lost_ask and self.rules.asks - self.asks > 1:
            self.lost_ask = True  # after the line itself is answered, and never the only ask left
        return result

    def _play(self, move: Move) -> Result:
        if move.kind == "accept":
            return self._say("your_call")  # Speech never closes a deal.
        if self.choosing:
            self.choosing = False
            return self._end("left", "let_go") if move.kind in ("walk_away", "refuse") else self._say("go_back")
        if move.kind == "walk_away":
            return self._walk_away()
        if move.kind in ("offer", "reason", "both"):
            return self._ask(move)
        return self._say("chat" if move.kind == "small_talk" else "ask_again")

    def _ask(self, move: Move) -> Result:
        if move.tone == "rude" and move.kind == "reason" and (move.strength == 1 or move.reason_type == "other"):
            # Only an insult. The judge may rate "you rob everyone" as a strong reason, but its type is always "other".
            return self._say("last_price" if self.last_price else "firm")
        amount = move.amount if move.kind != "reason" else None
        if amount is not None and not self._beats(self.price, amount):
            self.agreed = self._kinder(amount, self.shown)
            return self._say("agree")
        if amount is not None and self._outrageous(amount):
            return self._insult()
        if self.waiting and self.waiting.same_ask(move):
            return self._repair(amount)

        effects = []
        if amount is not None and (self.best_offer is None or self._beats(amount, self.best_offer)):
            effects.append(self.rules.offer)
        if move.kind != "offer" and not move.repeated:
            effects.append(Fraction(self.rules.reason * STRENGTH[move.strength], 100))
        if self.last_price:
            return self._say("last_price")
        if not effects:
            return self._say("hold")
        if self.asks >= self.rules.asks - self.lost_ask:
            self.last_price = True
            self.waiting = None
            self._remember("asked_too_much")
            return self._say("last_price")

        effect = sum(effects) / Fraction(len(effects))
        drop = (self.price - self.secret) * ASK_SHARE[self.asks] * effect / 10000
        firm = self.price - drop
        lower = self.price - drop / 2 if move.hesitant else firm
        shown_before = self.shown
        taken = self._lower(lower, amount)
        self.asks += 1
        self.waiting = None
        if move.hesitant and not taken:
            if_firm = amount if amount is not None and not self._beats(firm, amount) else self._round_up(firm)
            self.waiting = HesitantAsk(move, drop / 2, self.shown, if_firm)
            self.hesitant_asks.append(self.waiting)
        if amount is not None:
            self.best_offer = amount if self.best_offer is None or self._beats(amount, self.best_offer) else self.best_offer
        if move.kind != "offer" and not move.repeated:
            self.reasons.append(move.reason_type)
        return self._answer(taken, shown_before)

    def _repair(self, amount: int | None) -> Result:
        """The rest of the drop, without using another ask. Anything new in the line is left for a later one."""
        ask, self.waiting = self.waiting, None
        ask.repaired = True
        shown_before = self.shown
        taken = self._lower(self.price - ask.rest, amount)
        return self._answer(taken, shown_before)

    def _lower(self, lower: Fraction, amount: int | None) -> bool:
        """Come down. True if the player's own offer was enough, so the price stops there."""
        if amount is None or self._beats(lower, amount):
            self.price = lower
            return False
        if self._beats(amount, self._round_up(lower)):
            self.would_have_taken = self._round_up(lower)
        self.price = Fraction(amount)
        self.agreed = self._kinder(amount, self.shown)
        return True

    def _answer(self, taken: bool, shown_before: int) -> Result:
        if taken:
            return self._say("agree")
        # A small discount can round back to the same price. The seller must not sound as if they came down.
        return self._say("lower" if self._beats(shown_before, self.shown) else "firm")

    def _walk_away(self) -> Result:
        if self.walked or self.last_price:
            self.choosing = True
            return self._say("let_go")
        self.walked = True
        self.waiting = None
        share = Fraction(self.rules.walk_away, 100 if self.asks else 200)
        self.price -= (self.price - self.secret) * share
        self._remember("walk_away_worked")
        return self._say("call_back")

    def _insult(self) -> Result:
        self.insults += 1
        if self.insults == 1:
            return self._say("warn")
        self.key_moment = "offended"
        return self._end("offended", "send_off")

    def _end(self, outcome: str, reaction: str) -> Result:
        self.outcome = outcome
        self.key_moment = self.key_moment or ("never_walked_away" if self.asks else "took_first_price")
        return self._say(reaction)

    def _remember(self, moment: str) -> None:
        """Mistakes explain a round better than a walk-away that worked, so they replace it."""
        if self.key_moment in (None, "walk_away_worked"):
            self.key_moment = moment

    def _say(self, reaction: str) -> Result:
        return Result(reaction, self.shown, self.outcome)

    def _round_up(self, price: Fraction) -> int:
        return (floor if self.up else ceil)(price / self.step) * self.step

    def _beats(self, one: Fraction | int, other: Fraction | int) -> bool:
        """Whether the first is better for the seller: a higher price, or a lower salary."""
        return one < other if self.up else one > other

    def _kinder(self, one: int, other: int) -> int:
        """The one that is better for the player."""
        return max(one, other) if self.up else min(one, other)

    def _outrageous(self, amount: int) -> bool:
        """Under half of what the seller would take, or over one and a half times what the employer would give."""
        return amount * 2 > self.secret * 3 if self.up else amount * 2 < self.secret
