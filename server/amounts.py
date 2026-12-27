"""Big amounts, for the levels where people say "12 thousand", "साढ़े ग्यारह हज़ार", "6.5 lakh" or just "11". No AI here."""

import re
from dataclasses import replace

from engine import Move

THOUSAND = "thousand hazaar hazar हज़ार हजार হাজার હજાર ਹਜ਼ਾਰ ਹਜਾਰ ହଜାର వేల ஆயிர ಸಾವಿರ ആയിര".split()
LAKH = "lakh lac लाख লাখ লক্ষ લાખ ਲੱਖ ଲକ୍ଷ ଲାଖ లక్ష லட்ச ಲಕ್ಷ ലക്ഷ".split()
UNITS = {word: 1000 for word in THOUSAND} | {word: 100_000 for word in LAKH}
# Said before the number: "saadhe six" is 6.5, "sava six" is 6.25 and "paune seven" is 6.75.
PARTS = {word: 0.5 for word in "saadhe sadhe साढ़े साढे साडे সাড়ে સાડા ਸਾਢੇ ସାଢ଼େ".split()} | {
    word: 0.25 for word in "sava सवा সোয়া સવા ਸਵਾ ସଵା".split()} | {word: -0.25 for word in "paune पौने पावणे পৌনে પોણા ਪੌਣੇ ପଉଣେ".split()}
PERCENT = re.compile(
    "%|percent|per cent|प्रतिशत|फ़ीसदी|फीसदी|पर्सेंट|परसेंट|टक्के|শতাংশ|পারসেন্ট|ટકા|પર્સેન્ટ|ਫ਼ੀਸਦੀ|ਫੀਸਦੀ|ਪ੍ਰਤੀਸ਼ਤ|ਪਰਸੈਂਟ|ପ୍ରତିଶତ|ପର୍ସେଣ୍ଟ"
    "|శాతం|పర్సెంట్|சதவீத|சதவிகித|பர்சென்ட்|ಶೇಕಡಾ|ಪರ್ಸೆಂಟ್|ശതമാന|പെർസെന്റ്", re.I
)
_NUMBER = r"(\d+(?:\.\d+)?)"
_WORDS = "|".join(sorted(UNITS, key=len, reverse=True))
# The rest of the unit's word goes too: many languages join an ending to it.
_UNIT = rf"(?:({_WORDS})[^\s\d.,!?।-]*|(k|lpa)\b)"
_AMOUNT = re.compile(rf"(?:({'|'.join(PARTS)})\s+)?{_NUMBER}( and a half)?[\s-]*{_UNIT}(?:\s+{_NUMBER}[\s-]*{_UNIT}|\s+(\d{{3}})(?!\d))?", re.I)


def _unit(word: str | None, short: str | None) -> int:
    return UNITS[word.lower()] if word else 1000 if short.lower() == "k" else 100_000


def write_out(text: str) -> str:
    """Digits with a unit as one number: "6 lakh 50 thousand" is 650000. Digits must already be 0 to 9."""
    text = re.sub(r"(?<=\d),(?=\d)", "", text)
    text = re.sub(r"(?<=\d) point (?=\d)", ".", text, flags=re.I)

    def whole(match: re.Match) -> str:
        part, number, half, word, short, more, more_word, more_short, hundreds = match.groups()
        value = float(number) + (PARTS[part.lower()] if part else 0) + (0.5 if half else 0)
        total = value * _unit(word, short)
        if more:
            total += float(more) * _unit(more_word, more_short)
        return f"{round(total + int(hundreds or 0))} "

    return _AMOUNT.sub(whole, text)


def fits(amount: int, numbers: list[int], character: dict) -> bool:
    """Whether the judge's amount can come from the digits in the line, allowing for a part said in words."""
    return any(
        amount in (number, number * character["scale"]) or any(number % unit == 0 and 0 < amount - number < unit for unit in (1000, 100_000))
        for number in numbers if number
    )


def settle(move: Move, text: str, character: dict, offer: int) -> Move:
    """Turn "11" into 11,000 and "10% more" into rupees. What can't be a price for this item is asked about, or left out of a reason."""
    if move.amount is None:
        return move
    amount, first, up = move.amount, character["first_price"], character.get("up", False)
    if up and amount <= 100 and PERCENT.search(text):
        return replace(move, amount=round(offer * (100 + amount) / 100))
    if amount < 100:
        low, high = (first * 8 // 10, first * 2) if up else (first * 3 // 10, first * 11 // 10)
        if low <= amount * character["scale"] <= high:
            return replace(move, amount=amount * character["scale"])
        if move.kind == "both":
            return replace(move, kind="reason", amount=None)  # 9 months old, 80% battery, 2nd floor
        return Move("unclear", tone=move.tone)
    if up and amount * 2 < first:
        return Move("unclear", tone=move.tone)  # most likely a month's pay
    return move
