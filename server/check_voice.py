"""How long is one spoken turn? A made-up player line goes through Saaras, the judge, the engine, the actor and Bulbul.

Also saves one jacket seller clip per mood to Barganing/voice-samples. Uses credits.
"""

import asyncio
import base64
import statistics
import sys
import time
import wave
from array import array
from pathlib import Path

from sarvamai import RealtimeAudioInput, RealtimeEnd

import characters
import moves
import sarvam
from engine import RULES, Round
from replies import format_price, reply

RUNS = 10
PLAYER_VOICE = "ritu_hi_conversation"
PLAYER_DELIVERY = {"pace": 1.0, "loudness": 1.0, "temperature": 0.6}
PLAYER_LINES = ["भैया, सामने वाली दुकान 900 में दे रही है।", "मेरा budget इतना नहीं है, 600 में दे दो।"]
PIECE = sarvam.MIC_RATE * 2 // 10  # 100 ms of 16-bit audio
QUIET = 300
SAMPLES = Path(__file__).parents[2] / "voice-samples"


async def audio(text: str, speaker: str, delivery: dict, rate: int = sarvam.VOICE_RATE) -> bytes:
    return b"".join([chunk async for chunk in sarvam.speak(text, speaker, delivery, rate)])


def trim_end(sound: bytes) -> bytes:
    """Drop the quiet tail, so the clock starts when the voice really stops."""
    samples = array("h", sound[: len(sound) // 2 * 2])
    end = len(samples)
    while end and abs(samples[end - 1]) < QUIET:
        end -= 1
    return samples[:end].tobytes()


async def hear(sound: bytes, keyterms: list[str], language: str = "hi-IN") -> tuple[str, float, float, float]:
    """The final text, then when the voice stopped, when Saaras noticed, and when the text arrived."""
    async with sarvam.listen(keyterms, language) as ears:
        stopped = noticed = None

        async def talk():
            nonlocal stopped
            start = time.perf_counter()
            pieces = [sound[i : i + PIECE] for i in range(0, len(sound), PIECE)]
            for count in range(len(pieces) + 80):  # the voice, then up to 8 s of quiet
                piece = pieces[count] if count < len(pieces) else bytes(PIECE)
                # A real mic delivers each piece only once it has been spoken.
                await asyncio.sleep(max(0, start + (count + 1) * 0.1 - time.perf_counter()))
                await ears.send_realtime_audio_input(RealtimeAudioInput(audio=base64.b64encode(piece).decode()))
                if count == len(pieces) - 1:
                    stopped = time.perf_counter()

        talking = asyncio.create_task(talk())
        try:
            async for message in ears:
                if message.event == "vad.speech_end":
                    noticed = time.perf_counter()
                elif message.event == "transcript.final" and stopped:
                    return message.text, stopped, noticed or time.perf_counter(), time.perf_counter()
                elif message.event == "error":
                    raise RuntimeError(f"Saaras: {message.code}")
        finally:
            talking.cancel()
            await ears.send_realtime_end(RealtimeEnd())
    raise RuntimeError("Saaras closed without a final text")


async def turn(sound: bytes, seller: dict, mood: str) -> dict:
    text, stopped, noticed, heard = await hear(sound, seller["keyterms"])
    game = Round(1200, 700, RULES[mood])
    moves._judged.clear()
    move = await moves.read(text, seller, [])
    judged = time.perf_counter()
    result = game.play(move)
    line, acted = await reply(seller, mood, result, text, [], f"check-{judged}")
    worded = time.perf_counter()
    first = None
    async for _ in sarvam.speak(line, seller["speaker"], seller["moods"][mood]):
        first = first or time.perf_counter()
    return {
        "heard": text, "move": move, "reaction": result.reaction, "line": line, "acted": acted,
        "notice the end": noticed - stopped, "final text": heard - noticed, "judge": judged - heard,
        "actor": worded - judged, "first audio": first - worded, "total": first - stopped,
    }


async def save_samples(seller: dict) -> None:
    SAMPLES.mkdir(exist_ok=True)
    for mood, feel in seller["moods"].items():
        line = feel["lines"]["lower"].replace("{PRICE}", format_price(1000))
        path = SAMPLES / f"{seller['id']}_{mood}.wav"
        with wave.open(str(path), "wb") as clip:
            clip.setnchannels(1)
            clip.setsampwidth(2)
            clip.setframerate(sarvam.VOICE_RATE)
            clip.writeframes(await audio(line, seller["speaker"], feel))
        print(f"Saved {path}: {line}")


async def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    runs = int(sys.argv[1]) if len(sys.argv) > 1 else RUNS
    seller = characters.load("jacket_seller")
    await save_samples(seller)
    sounds = [trim_end(await audio(line, PLAYER_VOICE, PLAYER_DELIVERY, sarvam.MIC_RATE)) for line in PLAYER_LINES]

    turns = []
    for run in range(runs):
        mood = list(RULES)[run % len(RULES)]
        try:
            done = await turn(sounds[run % len(sounds)], seller, mood)
        except Exception as error:
            print(f"{run + 1}. {type(error).__name__}: {str(error)[:200]}")
            continue
        turns.append(done)
        move = done["move"]
        print(f"{run + 1}. {mood}: heard {done['heard']!r}")
        print(f"   {move.kind}, amount {move.amount}, strength {move.strength}, {move.reason_type} -> {done['reaction']}")
        print(f"   {'actor' if done['acted'] else 'PREPARED'}: {done['line']}  ({done['total']:.2f} s)")

    print(f"\n{len(turns)} of {runs} turns finished. Median and slowest, in seconds:")
    if turns:
        for step in ("notice the end", "final text", "judge", "actor", "first audio", "total"):
            times = [done[step] for done in turns]
            print(f"{step:<15} {statistics.median(times):.2f}  {max(times):.2f}")


if __name__ == "__main__":
    asyncio.run(main())
