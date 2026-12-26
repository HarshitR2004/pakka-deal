"""Price rules from ARCHITECTURE.md section 5. No AI and no clock: the same moves always give the same result."""

from dataclasses import dataclass, field
from fractions import Fraction
from math import ceil


@dataclass(frozen=True)
class Move:
    """What the player said, as read by the rules or the judge in moves.py."""

    kind: str  # offer, reason, both, walk_away, accept, refuse, small_talk or unclear
    amount: int | None = None
    strength: int | None = None
    reason_type: str | None = None
    repeated: bool = False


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


def stars_for(first: int, secret: int, final: Fraction | int) -> int:
    won = Fraction(first - final, first - secret) if final < first else 0
    if won <= 0:
        return 0
    return 3 if won >= Fraction(80, 100) else 2 if won >= Fraction(60, 100) else 1


@dataclass
class Round:
    first: int
    secret: int
    rules: MoodRules
    step: int = 1  # shown and spoken prices are rounded up to this; stars use the exact price
    price: Fraction = field(init=False)
    asks: int = 0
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

    def __post_init__(self):
        self.price = Fraction(self.first)

    @property
    def stars(self) -> int:
        return stars_for(self.first, self.secret, self.price) if self.outcome == "deal" else 0

    @property
    def shown(self) -> int:
        return self._round_up(self.price) if self.paid is None else self.paid

    def leave(self) -> None:
        self._end("left", "let_go")

    def play(self, move: Move) -> Result:
        if self.outcome:
            raise ValueError("The round is over")
        if move.kind == "accept":
            return self._deal(self.price, self.shown)
        if self.choosing:
            self.choosing = False
            return self._end("left", "let_go") if move.kind in ("walk_away", "refuse") else self._say("go_back")
        if move.kind == "walk_away":
            return self._walk_away()
        if move.kind in ("offer", "reason", "both"):
            return self._ask(move)
        return self._say("chat" if move.kind == "small_talk" else "ask_again")

    def _ask(self, move: Move) -> Result:
        amount = move.amount if move.kind != "reason" else None
        if amount is not None and amount >= self.price:
            return self._deal(self.price, min(amount, self.shown))
        if amount is not None and amount * 2 < self.secret:
            return self._insult()

        effects = []
        if amount is not None and (self.best_offer is None or amount > self.best_offer):
            effects.append(self.rules.offer)
        if move.kind != "offer" and not move.repeated:
            effects.append(Fraction(self.rules.reason * STRENGTH[move.strength], 100))
        if self.last_price:
            return self._say("last_price")
        if not effects:
            return self._say("hold")
        if self.asks >= self.rules.asks:
            self.last_price = True
            self._remember("asked_too_much")
            return self._say("last_price")

        effect = sum(effects) / Fraction(len(effects))
        lower = self.price - (self.price - self.secret) * ASK_SHARE[self.asks] * effect / 10000
        if amount is not None and amount >= lower:
            if amount > self._round_up(lower):
                self.would_have_taken = self._round_up(lower)
                self._remember("overpaid")
            return self._deal(Fraction(amount), amount)

        self.price = lower
        self.asks += 1
        if amount is not None:
            self.best_offer = max(amount, self.best_offer or 0)
        if move.kind != "offer" and not move.repeated:
            self.reasons.append(move.reason_type)
        return self._say("lower")

    def _walk_away(self) -> Result:
        if self.walked or self.last_price:
            self.choosing = True
            return self._say("let_go")
        self.walked = True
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

    def _deal(self, price: Fraction, paid: int) -> Result:
        self.price = price
        self.paid = paid
        return self._end("deal", "accept")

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
        return ceil(price / self.step) * self.step
