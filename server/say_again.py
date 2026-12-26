"""Remembers the moment before a hesitant ask, so the player can say it again after the round. Kept in memory only."""

import copy
import secrets
import time
from collections import OrderedDict
from dataclasses import dataclass, field, replace

from engine import Move, Round

KEEP_SECONDS = 30 * 60
TRIES = 5
MOST = 200


@dataclass(frozen=True)
class Before:
    """The round as it was just before the ask."""

    level: int
    mood: str
    game: Round
    recent: list[str]
    ask: Move | None = None
    language: str = "hi-IN"

    def as_first_asked(self, move: Move) -> Move:
        """The suggested line leaves out any reason the player gave the first time. It still counts."""
        firm = replace(self.ask, hesitant=False, tone=move.tone)
        if firm.amount is None:
            suggested = move.kind == "reason" and move.reason_type == "other"
        else:
            suggested = move.kind == "offer" and move.amount == firm.amount
        return firm if suggested and not move.hesitant else move

    def fresh(self) -> tuple[Round, list[str]]:
        return copy.deepcopy(self.game), list(self.recent)


@dataclass
class _Kept:
    before: Before
    tries: int = 0
    since: float = field(default_factory=time.monotonic)


_kept: OrderedDict[str, _Kept] = OrderedDict()


def _drop_old() -> None:
    while _kept and time.monotonic() - next(iter(_kept.values())).since > KEEP_SECONDS:
        _kept.popitem(last=False)


def keep(before: Before) -> str:
    _drop_old()
    while len(_kept) >= MOST:
        _kept.popitem(last=False)
    again_id = secrets.token_urlsafe(16)
    _kept[again_id] = _Kept(before)
    return again_id


def use(again_id: object) -> Before | None:
    """Uses up one try. None if the id is unknown, too old or has no tries left."""
    _drop_old()
    kept = _kept.get(again_id) if isinstance(again_id, str) else None
    if not kept or kept.tries >= TRIES:
        return None
    kept.tries += 1
    return kept.before
