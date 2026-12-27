"""Plays real rounds against the running server, with a Bulbul voice as the player. Uses credits.

A spoken yes never closes a deal, so every round says "ठीक है" first and then presses the button.

Start the server first (python main.py), then: python -m checks.check_round [first] [jacket] [auto] [interrupt] [shy]

"shy" plays each seller once with a hesitant ask: tomatoes repairs it, the other two say it again after the round.
A language code, such as ta-IN, plays one round in that language with the lines the game itself suggests.
"phone:ta-IN", "landlord:en-IN" and "hr:hi-IN" play the levels with big amounts, with a reason from level_lines.tsv.
"""

import asyncio
import json
import os
import statistics
import sys
import time

from websockets.asyncio.client import connect

import characters
import sarvam
from checks.check_language import PLAYERS
from checks.check_levels import NAMES, samples
from checks.check_voice import PIECE, PLAYER_DELIVERY, PLAYER_VOICE, trim_end
from round_manager import LEVELS

BUY = "(presses Buy)"
BUY_WHILE_TALKING = "(presses Buy while the seller is talking)"
BUTTONS = (BUY, BUY_WHILE_TALKING)

ROUNDS = {
    "first": (1, True, ["भैया, 40 में दे दो।", "रहने दो, भैया।", "ठीक है, पक्का।", BUY]),
    "jacket": (2, False, ["मेरा budget थोड़ा कम है।", "रहने दो, भैया।", "रहने दो।", "ठीक है।", BUY]),
    "auto": (3, True, ["Station पास ही है, 200 में चलो।", "रहने दो, भैया।", "ठीक है, चलो।", BUY_WHILE_TALKING]),
    "shy-tomatoes": (1, True, ["भैया, थोड़ा कम हो सकता है क्या?", "भैया, थोड़ा कम कर दीजिए।", "रहने दो, भैया।", "ठीक है।", BUY]),
    "shy-jacket": (2, False, ["Sorry भैया, 800 में दे दीजिए, नहीं तो कोई बात नहीं।", "रहने दो, भैया।", "ठीक है।", BUY]),
    "shy-auto": (3, False, ["Sorry भैया, थोड़ा कम हो सकता है क्या?", "रहने दो, भैया।", "ठीक है।", BUY]),
    "interrupt": (1, True, ["भैया, बहुत महंगा है, 40 में दे दो।", "ठीक है, पक्का।", BUY]),
}


# The seller for each language, so every seller is heard in several of them.
LANGUAGE_LEVELS = {
    "en-IN": 2, "ta-IN": 3, "te-IN": 1, "kn-IN": 2, "ml-IN": 3, "mr-IN": 1, "od-IN": 2, "bn-IN": 3, "gu-IN": 1, "pa-IN": 2,
}


async def play_language(code: str) -> list[float]:
    level = LANGUAGE_LEVELS[code]
    seller = characters.load(LEVELS[level], code)
    offer = {1: "40", 2: "800", 3: "200"}[level]
    yes = next(example["say"] for example in seller["language"]["judge_examples"] if example["move"] == "accept")
    lines = [seller["firm_request"], seller["firm_ask"].replace("{PRICE}", offer), seller["language"]["leave"], yes, BUY]
    waits, _ = await talk(code, {"type": "start_round", "level": level, "first_ever": False, "language": code}, lines, code)
    return waits


BIG_OFFERS = {"phone": "9,500", "landlord": "15,500", "hr": "7,00,000"}


async def play_level(name: str) -> list[float]:
    who, code = name.split(":")
    level, seller = next(level for level, each in LEVELS.items() if each == who), characters.load(who, code)
    lines = [
        samples(who, code)[5][3], seller["firm_request"], seller["firm_ask"].replace("{PRICE}", BIG_OFFERS[who]), seller["language"]["leave"],
        "ठीक है।" if code == characters.HINDI else next(each["say"] for each in seller["language"]["judge_examples"] if each["move"] == "accept"), BUY,
    ]
    waits, _ = await talk(name, {"type": "start_round", "level": level, "first_ever": False, "language": code}, lines, code)
    return waits


async def play(name: str) -> list[float]:
    level, first_ever, lines = ROUNDS[name]
    waits, moment = await talk(name, {"type": "start_round", "level": level, "first_ever": first_ever}, lines)
    if name in ("shy-jacket", "shy-auto") and "again_id" in moment:
        for line in (lines[0], moment["say"]):
            more, _ = await talk(f"{name}, said again", {"type": "say_again", "id": moment["again_id"]}, [line])
            waits += more
    return waits


async def talk(name: str, start: dict, lines: list[str], code: str = characters.HINDI) -> tuple[list[float], dict]:
    voice = PLAYER_VOICE if code == characters.HINDI else PLAYERS[code]
    sounds = [
        line if line in BUTTONS
        else trim_end(b"".join([part async for part in sarvam.speak(line, voice, PLAYER_DELIVERY, sarvam.MIC_RATE, code)]))
        for line in lines
    ]
    log, waits, moment = [], [], {}
    pending: list[bytes] = []  # what the mic will pick up next
    stopped = None  # when the player's voice last ended
    tasks = set()
    price = 0

    async with connect(f"ws://localhost:{os.environ.get('PORT', 8000)}/ws/round", origin="http://localhost:3000") as socket:
        async def mic():
            nonlocal stopped
            start, count = time.perf_counter(), 0
            while True:
                piece = pending.pop(0) if pending else None
                count += 1
                await asyncio.sleep(max(0, start + count * 0.1 - time.perf_counter()))
                await socket.send((piece or b"").ljust(PIECE, b"\0"))
                if piece and not pending:
                    stopped = time.perf_counter()

        def say():
            if sounds:
                log.append(f"  you:    {lines[len(lines) - len(sounds)]}")
                sound = sounds.pop(0)
                if sound in BUTTONS:
                    tasks.add(asyncio.create_task(socket.send(json.dumps({"type": "buy", "price": price}))))
                    return
                pending.extend(sound[i : i + PIECE] for i in range(0, len(sound), PIECE))

        async def finish(line_id: str, seconds: float):
            await asyncio.sleep(seconds)
            await socket.send(json.dumps({"type": "playback_done", "line_id": line_id}))

        await socket.send(json.dumps(start))
        tasks.add(asyncio.create_task(mic()))
        first_sound, size, playing = None, 0, None
        async for message in socket:
            if isinstance(message, bytes):
                if first_sound is None:
                    first_sound = time.perf_counter()
                    if stopped:
                        waits.append(first_sound - stopped)
                        log[-1] += f"  ({waits[-1]:.2f} s)"
                        stopped = None
                    if sounds and sounds[0] == BUY_WHILE_TALKING:
                        asyncio.get_running_loop().call_later(0.5, say)
                    if name == "interrupt" and len(sounds) == len(lines):
                        say()
                size += len(message)
                continue
            message = json.loads(message)
            kind = message["type"]
            if kind == "line_started":
                first_sound, size = None, 0
                log.append(f"  seller: [{message['line_id']}] {message['text']}")
            elif kind == "line_ended":
                log[-1] += f"  [{size / (sarvam.VOICE_RATE * 2):.2f} s long]"
                left = size / (sarvam.VOICE_RATE * 2) - (time.perf_counter() - (first_sound or time.perf_counter()))
                playing = asyncio.create_task(finish(message["line_id"], max(0, left)))
                tasks.add(playing)
            elif kind == "stop_audio":
                log.append("  -- the seller was cut off")
                if playing:
                    playing.cancel()
            elif kind == "state":
                price = message["current_price"]
                if message["phase"] in ("waiting", "choice"):
                    log.append(f"  -- {message['phase']} at {message['current_price']}")
                    if not pending and not (name == "interrupt" and len(sounds) == len(lines) - 1 and stopped):
                        say()
            elif kind == "hint":
                log.append(f"  hint:   {message['text']} {message['say']}")
            elif kind in ("round_ended", "say_again_ended", "trouble"):
                moment = message.get("reveal", {}).get("key_moment", {})
                log.append("  " + json.dumps(message, ensure_ascii=False))
                break
        for task in tasks:
            task.cancel()
    print(f"\n{name}\n" + "\n".join(log))
    return waits, moment


async def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    names = [name for name in (*ROUNDS, *LANGUAGE_LEVELS) if name in sys.argv[1:] or name.split("-")[0] in sys.argv[1:]] or ([] if any(":" in name for name in sys.argv) else list(ROUNDS))
    names += [name for name in sys.argv[1:] if name.split(":")[0] in NAMES]
    rounds = (play_level(name) if ":" in name else play_language(name) if name in LANGUAGE_LEVELS else play(name) for name in names)
    results = await asyncio.gather(*(asyncio.wait_for(each, 100) for each in rounds), return_exceptions=True)
    waits = []
    for name, result in zip(names, results):
        if isinstance(result, BaseException):
            print(f"\n{name} failed: {type(result).__name__}: {str(result)[:200]}")
        else:
            waits += result
    if waits:
        print(f"\nPlayer stops to seller starts: median {statistics.median(waits):.2f} s, slowest {max(waits):.2f} s, {len(waits)} replies")


if __name__ == "__main__":
    asyncio.run(main())
