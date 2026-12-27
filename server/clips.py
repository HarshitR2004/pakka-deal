"""Seller audio made before it is needed, and kept in clips/ so it is paid for only once."""

import asyncio
import hashlib
import logging
from pathlib import Path

import sarvam
from replies import REACTIONS, format_price

FOLDER = Path(__file__).with_name("clips")

_few_at_once = asyncio.Semaphore(4)


async def get(text: str, character: dict, mood: str) -> bytes:
    """The whole clip. Raises if it isn't ready and Bulbul can't make it."""
    feel = character["moods"][mood]
    delivery = {name: feel[name] for name in ("pace", "loudness", "temperature")}
    name = hashlib.sha256(repr((sarvam.aloud(text, character["language"]["code"]), character["speaker"], delivery, sarvam.VOICE_RATE)).encode()).hexdigest()[:32]
    path = FOLDER / f"{name}.pcm"
    if path.exists():
        return path.read_bytes()
    async with _few_at_once:
        audio = b"".join([chunk async for chunk in sarvam.speak(text, character["speaker"], delivery, sarvam.VOICE_RATE, character["language"]["code"])])
    if not audio:
        raise RuntimeError("Bulbul sent no audio")
    try:
        FOLDER.mkdir(exist_ok=True)
        path.write_bytes(audio)
    except OSError:  # Vercel's disk is read-only.
        logging.warning("A clip could not be saved")
    return audio


def nudge(character: dict) -> str:
    return character["language"]["nudge"]


def greeting(character: dict, mood: str) -> str:
    return character["moods"][mood]["lines"]["greeting"].replace("{PRICE}", format_price(character["first_price"]))


def call_back_opening(character: dict, mood: str) -> str:
    """The part before the price, which can play while the rest is being made."""
    return character["moods"][mood]["lines"]["call_back"].partition("{PRICE}")[0]


def fallback(character: dict, mood: str, reaction: str) -> str:
    if reaction in character["fallback"]:
        return character["fallback"][reaction]
    needs_price = REACTIONS[reaction][1]
    return character["fallback"]["price"] if needs_price else character["moods"][mood]["lines"][reaction]


async def prepare(characters: list[dict]) -> None:
    lines = {
        (character["id"], mood, text): (text, character, mood)
        for character in characters
        for mood in character["moods"]
        for text in [
            nudge(character),
            greeting(character, mood),
            call_back_opening(character, mood),
            *(fallback(character, mood, reaction) for reaction in REACTIONS),
        ]
    }
    results = await asyncio.gather(*(get(*line) for line in lines.values()), return_exceptions=True)
    failed = [type(result).__name__ for result in results if isinstance(result, Exception)]
    if failed:
        logging.warning("%d of %d clips could not be made: %s", len(failed), len(results), sorted(set(failed)))
