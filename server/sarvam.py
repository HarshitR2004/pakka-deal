"""Every call to Sarvam: listening, the judge, the actor and the seller's voice."""

import json
import os
import re
from collections.abc import AsyncIterator
from functools import cache
from pathlib import Path

from sarvamai import AsyncSarvamAI

VOICE_RATE = 24000
MIC_RATE = 16000


@cache
def client() -> AsyncSarvamAI:
    env_file = Path(__file__).parent.parent / ".env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8-sig").splitlines():
            name, separator, value = line.partition("=")
            if separator:
                os.environ.setdefault(name.strip(), value.strip())
    return AsyncSarvamAI(api_subscription_key=os.environ["SARVAM_API_KEY"])


async def judge(instructions: str, line: str, schema: dict) -> dict:
    """Fill in the form for one line. Raises if Sarvam fails or the answer is not JSON."""
    response = await client().chat.completions_v2(
        model="sarvam-105b",
        messages=[{"role": "system", "content": instructions}, {"role": "user", "content": line}],
        reasoning_effort=None,
        temperature=0,
        seed=7,
        max_tokens=100,
        response_format={"type": "json_schema", "json_schema": {"name": "move", "strict": True, "schema": schema}},
    )
    return json.loads(response.choices[0].message.content)


async def feel(line: str, questions: dict[str, str], setting: str = "A customer is bargaining with a seller in an Indian market.") -> dict[str, float]:
    """How likely each question is a yes for this line, from Prism. It answers in about 0.1 s."""
    response = await client().decisions.create(
        model="sarvam-prism",
        state={"setting": setting, "customer_said" if "customer" in setting else "candidate_said": line},
        questions={name: {"type": "noul", "instructions": text} for name, text in questions.items()},
    )
    return {name: response.answers[name].noul for name in questions}


async def act(instructions: str, turn: str, round_id: str) -> str:
    """One seller line, or an empty string if it was cut off."""
    response = await client().chat.completions_v2(
        model="sarvam-105b-conversations",
        messages=[{"role": "system", "content": instructions}, {"role": "user", "content": turn}],
        temperature=0.6,
        max_tokens=100,
        session_affinity=round_id,
    )
    choice = response.choices[0]
    return (choice.message.content or "").strip() if choice.finish_reason == "stop" else ""


KANNADA_HUNDREDS = " ನೂರ ಇನ್ನೂರ ಮುನ್ನೂರ ನಾನೂರ ಐನೂರ ಆರುನೂರ ಏಳುನೂರ ಎಂಟುನೂರ ಒಂಬೈನೂರ".split(" ")
KANNADA_TENS = " ಹತ್ತು ಇಪ್ಪತ್ತು ಮೂವತ್ತು ನಲವತ್ತು ಐವತ್ತು ಅರವತ್ತು ಎಪ್ಪತ್ತು ಎಂಬತ್ತು ತೊಂಬತ್ತು".split(" ")


def aloud(text: str, language: str) -> str:
    """What to give the voice. In Kannada, Bulbul reads 230 as "two hundred" and 1,170 as "eleven hundred", so those go as words."""
    if language != "kn-IN":
        return text

    def in_words(match: re.Match) -> str:
        thousands, rest = divmod(int(match[0].replace(",", "")), 1000)
        hundreds, rest = divmod(rest, 100)
        if thousands > 1 or not hundreds or not rest or rest % 10:
            return match[0]  # Bulbul reads these correctly
        return f"{'ಸಾವಿರದ ' if thousands else ''}{KANNADA_HUNDREDS[hundreds]} {KANNADA_TENS[rest // 10]}"

    return re.sub(r"\d[\d,]*\d", in_words, text)


async def speak(text: str, speaker: str, delivery: dict, rate: int = VOICE_RATE, language: str = "hi-IN") -> AsyncIterator[bytes]:
    """Raw 16-bit mono audio, arriving while Bulbul is still speaking. Never splits a sample."""
    left = b""
    async for chunk in client().text_to_speech.convert_stream(
        text=aloud(text, language),
        language_code=language,
        model="bulbul:v4-flash",
        speaker=speaker,
        pace=delivery["pace"],
        loudness=delivery["loudness"],
        temperature=delivery["temperature"],
        speech_sample_rate=rate,
        output_audio_codec="linear16",
        enable_preprocessing=True,
    ):
        chunk = left + chunk
        whole = len(chunk) // 2 * 2
        left = chunk[whole:]
        if whole:
            yield chunk[:whole]


def live_code(language: str) -> str:
    return "or-IN" if language == "od-IN" else language  # only live listening calls Odia that


def listen(keyterms: list[str], language: str = "hi-IN"):
    """One live connection to Saaras for the round. Leave item names out of `keyterms`: "jacket" once replaced a price."""
    return client().speech_to_text_realtime_streaming.connect(
        language_code=live_code(language),
        model="saaras:v4",
        mode="codemix",
        stream_type="fast",
        endpointing="vad",
        silence_duration_ms="700",
        sample_rate=str(MIC_RATE),
        keyterms=json.dumps(keyterms),
    )


def dictate(language: str = "hi-IN"):
    """One live connection to Dictate, for the line said again after the round.

    Use its `transcript.final`, the words as they were said. The tidied `dictation.final` can drop the hesitation.
    """
    return client().dictate_streaming.connect(
        language_code=live_code(language),
        mode="codemix",
        stream_type="fast",
        endpointing="vad",
        silence_duration_ms="700",
        encoding="linear16",
        sample_rate=str(MIC_RATE),
    )
