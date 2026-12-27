"""Lets the player say a hesitant ask again after the round.

The moment before the ask travels in the id itself, signed so that nobody can change it. Online, the new connection may
reach another copy of the server, which has no memory of the round.
"""

import base64
import copy
import hmac
import os
import pickle
import secrets
import time
from dataclasses import dataclass, replace

from engine import Move, Round

KEEP_SECONDS = 30 * 60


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


_own_secret = secrets.token_bytes(32)


def _sign(body: bytes) -> bytes:
    key = os.environ.get("SARVAM_API_KEY", "").encode() or _own_secret
    return hmac.digest(key, b"say again" + body, "sha256")


def keep(before: Before) -> str:
    body = pickle.dumps((time.time(), before))
    return base64.urlsafe_b64encode(_sign(body) + body).decode()


def use(again_id: object) -> Before | None:
    """None if the id is not one of ours or is too old."""
    try:
        signed = base64.urlsafe_b64decode(again_id)
        signature, body = signed[:32], signed[32:]
        if not hmac.compare_digest(signature, _sign(body)):
            return None
        since, before = pickle.loads(body)  # safe only because the signature is ours
    except Exception:  # not an id at all, or from an older version of the game
        return None
    return before if time.time() - since <= KEEP_SECONDS else None
