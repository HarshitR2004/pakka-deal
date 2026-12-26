"""Every call to Sarvam: listening, the judge, the actor and the seller's voice."""

import json
import os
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


async def speak(text: str, speaker: str, delivery: dict, rate: int = VOICE_RATE) -> AsyncIterator[bytes]:
    """Raw 16-bit mono audio, arriving while Bulbul is still speaking. Never splits a sample."""
    left = b""
    async for chunk in client().text_to_speech.convert_stream(
        text=text,
        language_code="hi-IN",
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


def listen(keyterms: list[str]):
    """One live connection to Saaras for the round. Leave item names out of `keyterms`: "jacket" once replaced a price."""
    return client().speech_to_text_realtime_streaming.connect(
        language_code="hi-IN",
        model="saaras:v4",
        mode="codemix",
        stream_type="fast",
        endpointing="vad",
        silence_duration_ms="700",
        sample_rate=str(MIC_RATE),
        timestamp_granularity="word",
        keyterms=json.dumps(keyterms),
    )
