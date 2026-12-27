"""Sellers, one TOML file each. Their words are in languages/, one file per language."""

import re
import tomllib
from functools import cache
from pathlib import Path

HINDI = "hi-IN"
FOLDER = Path(__file__).parent.parent / "languages"
LANGUAGES = tuple(sorted(path.stem for path in FOLDER.glob("*.toml")))

# Sellers who can share lines. A language file has lines for each group, and any seller can have their own instead.
GROUPS = {"sabzi_seller": "shop", "jacket_seller": "shop", "auto_driver": "auto", "phone": "shop", "landlord": "shop"}
SAID_BY_PLAYER = ("hint", "firm_ask", "firm_request")


def pick(code: object) -> str:
    """The language to play in. Anything unknown means Hindi."""
    return code if code in LANGUAGES else HINDI


@cache
def _read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def load(character_id: str, code: str = HINDI) -> dict:
    """One seller in one language. Raises KeyError if the language file has a gap."""
    character = tomllib.loads(_read(Path(__file__).with_name(f"{character_id}.toml")))
    language = tomllib.loads(_read(FOLDER / f"{code}.toml"))
    group, own = language.get(GROUPS.get(character_id), {}), language["sellers"][character_id]
    shared = {**group, **own}

    character["language"] = {**{name: value for name, value in language.items() if name not in ("sellers", "shop", "auto", "private")}, "code": code}
    character["base_tone"] = f"{character.pop('tone')} {shared.get('speech') or language['speech']}"
    character["speaker"] = own["speaker"]
    character["keyterms"] = shared["keyterms"]
    for name in ("leave", "leaving", "judge_examples", "nudge"):  # said differently in a salary talk
        if name in own:
            character["language"][name] = own[name]
    for name in SAID_BY_PLAYER:
        character[name] = shared[name]
    if character.get("personal"):
        character["unsaid"] += f" {language['private']}"
    if "first_round" in character:
        character["first_round"] |= {
            "offer_hint": own["offer_hint"], "walk_away_hint": own.get("walk_away_hint", language["leave"]),
        }
    for fact, words in zip(character["facts"], own["fact_words"], strict=True):
        fact["words"] = words
    character["fallback"] = {"price": shared["fallback_price"], "accept": shared["fallback_accept"]}
    for mood, feel in character["moods"].items():
        lines = {**group.get("any", {}), **group.get(mood, {}), **own.get("any", {}), **own.get(mood, {})}
        feel["examples"] = lines.pop("examples")
        feel["lines"] = lines
        feel["max_words"] = round(feel["max_words"] * language.get("word_scale", 1))
    return character


def letters(language: dict) -> re.Pattern:
    """Matches one letter or sign of the language's own script."""
    return re.compile(f"[{language['letters']}]")
