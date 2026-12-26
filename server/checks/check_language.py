"""Checks one or more languages against Sarvam: the judge, the spelling of heard prices, the actor and the prepared lines. Uses credits.

python -m checks.check_language ta-IN [bn-IN ...] [judge] [ears] [actor] [back]     (all four if none is named)
No native speaker wrote or checked these lines, so a pass here only means that the models agree with them.
"""

import asyncio
import statistics
import sys
import time
from collections import Counter
from pathlib import Path

import characters
import moves
import sarvam
from checks.check_voice import PLAYER_DELIVERY, hear, trim_end
from engine import Result
from replies import REACTIONS, format_price, reply

RUNS = 3
CALLS_A_MINUTE = 50  # the limit for 105B is 60
SELLERS = ("sabzi_seller", "jacket_seller", "auto_driver")
PLAYERS = {
    "hi-IN": "ritu_hi_conversation", "en-IN": "simran_en_conversation", "ta-IN": "nila_ta_customer", "te-IN": "kavitha_te_conversation",
    "kn-IN": "chaitra_kn_conversation", "ml-IN": "anagha_ml_companion", "mr-IN": "ishita_mr_conversational", "od-IN": "rashmita_or_companion",
    "bn-IN": "roopa_bn_conversational", "gu-IN": "pooja_gu_conversational", "pa-IN": "harpreet_pa_narration",
}
ACTED = ("lower", "chat", "go_back")

_next_call = 0.0


async def turn_for_105b() -> None:
    global _next_call
    now = time.monotonic()
    _next_call = max(now, _next_call) + 60 / CALLS_A_MINUTE
    await asyncio.sleep(_next_call - 60 / CALLS_A_MINUTE - now)


def samples(code: str) -> list[tuple]:
    """Seller, label, move, amount and line: the labelled ones, then the lines the game asks the player to say."""
    rows = [row.split("\t") for row in Path(characters.__file__).parents[1].joinpath("language_lines.tsv").read_text(encoding="utf-8").splitlines()[1:]]
    lines = [(seller, label, move, int(amount) if amount else None, line) for language, seller, label, move, amount, line in rows if language == code]
    for name, price in zip(SELLERS, (50, 800, 220)):
        seller = characters.load(name, code)
        lines += [
            (name, "say", "offer", price, seller["firm_ask"].replace("{PRICE}", format_price(price))),
            (name, "say", "reason", None, seller["firm_request"]),
        ]
    return [*lines, ("sabzi_seller", "leave", "walk_away", None, characters.load("sabzi_seller", code)["language"]["leave"])]


async def read_fresh(line: str, seller: dict) -> tuple[moves.Move, float]:
    """One reading, by the rules or the judge, without the game's memory of earlier answers."""
    text = moves.split_numbers(line, seller["language"]) if seller["language"]["code"] != characters.HINDI else line
    simple = moves.read_simple(text) if seller["language"]["code"] == characters.HINDI else moves.read_simple_elsewhere(text, seller["language"])
    if simple:
        return simple, 0.0
    await turn_for_105b()
    start = time.perf_counter()
    form = await sarvam.judge(moves.instructions(seller), moves.question(text, []), moves.SCHEMA)
    return moves.to_move(form, text), time.perf_counter() - start


def wrong(label: str, move: str, amount: int | None, got: moves.Move) -> str:
    problems = []
    if got.kind != move:
        problems.append(f"{got.kind} instead of {move}")
    if got.amount != amount:
        problems.append(f"amount {got.amount} instead of {amount}")
    if got.hesitant != (label == "hesitant"):
        problems.append("called hesitant" if got.hesitant else "not called hesitant")
    return ", ".join(problems)


async def check_judge(code: str) -> None:
    lines = samples(code)

    async def one(line):
        name, label, move, amount, text = line
        try:
            got, seconds = await read_fresh(text, characters.load(name, code))
            return label, text, wrong(label, move, amount, got), seconds
        except Exception as error:
            return label, text, f"{type(error).__name__} {getattr(error, 'status_code', '')}", 0.0

    done = await asyncio.gather(*(one(line) for _ in range(RUNS) for line in lines))
    right, total = Counter(), Counter()
    for label, _, problem, _ in done:
        total[label] += 1
        right[label] += not problem
    print(f"\n{code} judge: {sum(right.values())}/{len(done)} right. " + ", ".join(f"{label} {right[label]}/{total[label]}" for label in total))
    for (label, text, problem), times in Counter((label, text, problem) for label, text, problem, _ in done if problem).items():
        print(f"  {times}/{RUNS} {label}: {text} -> {problem}")
    seconds = [time for *_, time in done if time]
    print(f"  time: median {statistics.median(seconds):.2f} s, slowest {max(seconds):.2f} s")


async def check_ears(code: str) -> None:
    """The lines with a price, spoken by Bulbul, and the lines the game asks for. Does the same meaning come back?"""
    print(f"\n{code} listening")
    right = total = 0
    lines = [line for line in samples(code) if line[3] is not None or line[1] in ("say", "leave")]
    for name, label, move, amount, text in lines:
        seller = characters.load(name, code)
        try:
            sound = b"".join([part async for part in sarvam.speak(text, PLAYERS[code], PLAYER_DELIVERY, sarvam.MIC_RATE, code)])
            heard, *_ = await hear(trim_end(sound), seller["keyterms"], code)
            problem = wrong(label, move, amount, (await read_fresh(heard, seller))[0])
        except Exception as error:
            heard, problem = "", f"{type(error).__name__}: {str(error)[:80]}"
        total += 1
        right += not problem
        print(f"  {'ok ' if not problem else 'NO '} {text} -> {heard}" + (f"   [{problem}]" if problem else ""))
    print(f"  {right}/{total} understood after being spoken")


async def check_actor(code: str) -> None:
    said = {move if label == "other" else label: line for _, label, move, _, line in samples(code)}
    jobs = [
        (characters.load(name, code), mood, reaction)
        for name in SELLERS for mood in characters.load(name, code)["moods"] for reaction in ACTED
    ]

    async def one(seller, mood, reaction):
        await turn_for_105b()
        start = time.perf_counter()
        price = seller["first_price"] * 9 // 10 // seller["price_step"] * seller["price_step"]
        text, acted = await reply(seller, mood, Result(reaction, price), seller["firm_request"] if reaction == "lower" else said["small_talk"], [], f"check-{start}")
        return seller["id"], mood, reaction, text, acted, time.perf_counter() - start

    done = await asyncio.gather(*(one(*job) for job in jobs))
    swapped = sum(not acted for *_, acted, _ in done)
    print(f"\n{code} actor: {swapped} of {len(done)} replies swapped for the prepared line. Median {statistics.median(row[-1] for row in done):.2f} s")
    for name, mood, reaction, text, acted, _ in done:
        print(f"  {'   ' if acted else 'PRE'} {name[:6]} {mood} {reaction}: {text}")


async def check_back(code: str) -> None:
    """105B puts every line into English, so someone who can't read the language can spot a line that says the wrong thing."""
    lines = {}
    for name in SELLERS:
        seller = characters.load(name, code)
        for mood, feel in seller["moods"].items():
            for reaction, line in feel["lines"].items():
                lines.setdefault(line, f"{mood} {reaction}")
            for line in feel["examples"]:
                lines.setdefault(line, f"{mood} example")
        for name in ("hint", "firm_ask", "firm_request"):
            lines.setdefault(seller[name], name)
        for name, line in seller["fallback"].items():
            lines.setdefault(line, f"fallback {name}")
    lines.setdefault(seller["language"]["leave"], "leave")
    lines.setdefault(seller["language"]["nudge"], "nudge")
    rows = list(lines.items())
    print(f"\n{code} back to English, {len(rows)} lines")
    parts = [rows[start : start + 10] for start in range(0, len(rows), 10)]

    async def translate(part):
        await turn_for_105b()
        messages = [{"role": "user", "content": (
                f"These are lines spoken in {seller['language']['name']} by a market seller, an auto driver or a customer. {{PRICE}} is a price. "
                "Translate each into plain English, literally. After the translation, add [ODD: why] only if a native speaker would find the line "
                "wrong, unnatural or misspelt in everyday speech. Keep the numbering, one line each, and write nothing else.\n"
                + "\n".join(f"{number}. {line}" for number, (line, _) in enumerate(part, 1))
            )}]
        response = await sarvam.client().chat.completions_v2(
            model="sarvam-105b", temperature=0, max_tokens=8000, reasoning_effort="low", messages=messages,
        )
        text = response.choices[0].message.content
        if not text:  # it sometimes thinks until it runs out of room
            await turn_for_105b()
            response = await sarvam.client().chat.completions_v2(model="sarvam-105b-conversations", temperature=0.1, max_tokens=1500, messages=messages)
            text = response.choices[0].message.content or ""
        return [row for row in text.splitlines() if row.strip()]

    for part, answers in zip(parts, await asyncio.gather(*map(translate, parts))):
        for number, (line, what) in enumerate(part):
            if "odd" in sys.argv and number < len(answers) and ("[ODD" not in answers[number] or "[ODD: why]" in answers[number]):
                continue
            print(f"  {what}: {line} = {answers[number].partition('. ')[2] if number < len(answers) else '?'}")


CHECKS = {"judge": check_judge, "ears": check_ears, "actor": check_actor, "back": check_back}


async def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    chosen = [name for name in CHECKS if name in sys.argv] or list(CHECKS)
    for code in [code for code in sys.argv[1:] if code in characters.LANGUAGES]:
        for name in chosen:
            await CHECKS[name](code)


if __name__ == "__main__":
    asyncio.run(main())
