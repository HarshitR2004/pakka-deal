"""Plays real rounds against the running server, with a Bulbul voice as the player. Uses credits.

Start the server first (python main.py), then: python check_round.py [first] [jacket] [interrupt]
"""

import asyncio
import json
import statistics
import sys
import time

from websockets.asyncio.client import connect

import sarvam
from check_voice import PIECE, PLAYER_DELIVERY, PLAYER_VOICE, audio, trim_end

ROUNDS = {
    "first": (1, True, ["भैया, 40 में दे दो।", "रहने दो, भैया।", "ठीक है, पक्का।"]),
    "jacket": (2, False, ["मेरा budget थोड़ा कम है।", "रहने दो, भैया।", "रहने दो।", "ठीक है।"]),
    "interrupt": (1, True, ["भैया, बहुत महंगा है, 40 में दे दो।", "ठीक है, पक्का।"]),
}


async def play(name: str) -> list[float]:
    level, first_ever, lines = ROUNDS[name]
    sounds = [trim_end(await audio(line, PLAYER_VOICE, PLAYER_DELIVERY, sarvam.MIC_RATE)) for line in lines]
    log, waits = [], []
    pending: list[bytes] = []  # what the mic will pick up next
    stopped = None  # when the player's voice last ended
    tasks = set()

    async with connect("ws://localhost:8000/ws/round", origin="http://localhost:3000") as socket:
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
                pending.extend(sound[i : i + PIECE] for i in range(0, len(sound), PIECE))

        async def finish(line_id: str, seconds: float):
            await asyncio.sleep(seconds)
            await socket.send(json.dumps({"type": "playback_done", "line_id": line_id}))

        await socket.send(json.dumps({"type": "start_round", "level": level, "first_ever": first_ever}))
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
                left = size / (sarvam.VOICE_RATE * 2) - (time.perf_counter() - (first_sound or time.perf_counter()))
                playing = asyncio.create_task(finish(message["line_id"], max(0, left)))
                tasks.add(playing)
            elif kind == "stop_audio":
                log.append("  -- the seller was cut off")
                if playing:
                    playing.cancel()
            elif kind == "state":
                if message["phase"] in ("waiting", "choice"):
                    log.append(f"  -- {message['phase']} at {message['current_price']}")
                    if not pending and not (name == "interrupt" and len(sounds) == len(lines) - 1 and stopped):
                        say()
            elif kind == "hint":
                log.append(f"  hint:   {message['text']} {message['say']}")
            elif kind in ("round_ended", "trouble"):
                log.append("  " + json.dumps(message, ensure_ascii=False))
                break
        for task in tasks:
            task.cancel()
    print(f"\n{name}\n" + "\n".join(log))
    return waits


async def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    names = [name for name in sys.argv[1:] if name in ROUNDS] or list(ROUNDS)
    results = await asyncio.gather(*(asyncio.wait_for(play(name), 100) for name in names), return_exceptions=True)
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
