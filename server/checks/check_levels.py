"""Checks the levels with big amounts, in every language, against Sarvam. Uses credits.

python -m checks.check_levels phone [landlord] [hr] [judge] [voices] [actor] [ta-IN ...]
"""

import asyncio
import re
import statistics
import sys
import time
from pathlib import Path

import amounts
import characters
import moves
import sarvam
from checks.check_language import RUNS, turn_for_105b, wrong
from checks.check_voice import hear, trim_end
from engine import Result
from replies import format_price, reply

NAMES = ("phone", "landlord", "hr")
SPOKEN = {"phone": (12000, 11300, 10700, 9500, 8400), "landlord": (18000, 17200, 16700, 15500, 14900), "hr": (600000, 625000, 655000, 710000, 745000)}


def samples(name: str, code: str) -> list[tuple]:
    rows = [row.split("\t") for row in Path(characters.__file__).parents[1].joinpath("level_lines.tsv").read_text(encoding="utf-8").splitlines()[1:]]
    return [(label, move, int(amount) if amount else None, line) for language, seller, label, move, amount, line in rows if (language, seller) == (code, name)]


async def check_judge(name: str, code: str) -> None:
    seller = characters.load(name, code)
    said = samples(name, code)
    price = SPOKEN[name][3]
    said += [
        ("say", "offer", price, seller["firm_ask"].replace("{PRICE}", format_price(price))), ("say", "reason", None, seller["firm_request"]),
        ("say", "walk_away", None, seller["language"]["leave"]),
    ]
    misses: dict = {}
    right = 0
    for _ in range(RUNS):
        for label, move, amount, line in said:
            moves._judged.clear()
            await turn_for_105b()
            got = await moves.read(line, seller, [], seller["first_price"])
            problem = wrong(label, move, amount, got)
            right += not problem
            if problem:
                misses[label, line, problem] = misses.get((label, line, problem), 0) + 1
    print(f"{name} {code} judge {right}/{RUNS * len(said)}" + "".join(f"\n    {times}/{RUNS} {label}: {line} -> {problem}" for (label, line, problem), times in misses.items()), flush=True)


async def check_voices(name: str, code: str) -> None:
    """Each mood's lower line with a price, spoken and heard again."""
    seller = characters.load(name, code)
    moods = list(seller["moods"].items())
    bad = []
    for place, price in enumerate(SPOKEN[name]):
        _, feel = moods[place % len(moods)]
        line = feel["lines"]["your_call"].replace("{PRICE}", format_price(price))
        sound = b"".join([part async for part in sarvam.speak(line, seller["speaker"], feel, sarvam.MIC_RATE, code)])
        heard, *_ = await hear(trim_end(sound), [], code)
        if str(price) not in re.findall(r"\d+", amounts.write_out(heard.translate(moves.DIGITS).replace("₹", ""))):
            bad.append(f"\n    {format_price(price)}: {heard}")
    print(f"{name} {code} voice {len(SPOKEN[name]) - len(bad)}/{len(SPOKEN[name])} heard back in digits" + "".join(bad), flush=True)


async def check_actor(name: str, code: str) -> None:
    seller = characters.load(name, code)
    swapped, times, lines = 0, [], []
    for mood in seller["moods"]:
        for reaction, said in (("lower", samples(name, code)[5][3]), ("chat", seller["firm_request"]), ("go_back", samples(name, code)[1][3])):
            await turn_for_105b()
            start = time.perf_counter()
            text, acted = await reply(seller, mood, Result(reaction, SPOKEN[name][1]), said, [], f"check-{start}")
            times.append(time.perf_counter() - start)
            swapped += not acted
            lines.append(f"\n    {'   ' if acted else 'PRE'} {mood} {reaction}: {text}")
    print(f"{name} {code} actor {swapped}/{len(lines)} swapped, median {statistics.median(times):.2f} s" + "".join(lines), flush=True)


CHECKS = {"judge": check_judge, "voices": check_voices, "actor": check_actor}


async def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    chosen = [name for name in CHECKS if name in sys.argv] or list(CHECKS)
    for name in [name for name in NAMES if name in sys.argv]:
        for check in chosen:
            for code in [code for code in characters.LANGUAGES if code in sys.argv] or characters.LANGUAGES:
                try:
                    await CHECKS[check](name, code)
                except Exception as error:
                    print(f"{name} {code} {check} FAILED {type(error).__name__}: {str(error)[:200]}", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
