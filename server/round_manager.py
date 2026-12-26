"""Runs one round: listens to the player, asks the engine for a price and speaks the reply.

It talks to the browser through two functions, so tests can run a round without a network.
"""

import asyncio
import base64
import logging
import random
import time
import uuid
from collections.abc import AsyncIterator, Awaitable, Callable
from dataclasses import dataclass

from sarvamai import RealtimeAudioInput

import characters
import clips
import moves
import sarvam
from engine import FIRST_ROUND, RULES, Result, Round
from replies import NUMBER_WORDS, format_price, reply

LEVELS = {1: "sabzi_seller", 2: "jacket_seller"}
SECRET_SHARES = (0.56, 0.58, 0.6, 0.63, 0.65)
FIRST_SECRET = 50

NUDGE_SECONDS = 6
LINE_SECONDS = 20
VOICE_SECONDS = 3
ROUND_SECONDS = 300  # an open tab must not use up credits for ever
MAX_FRAME = 16000

LINE_IDS = {"call_back": "callback", "let_go": "no_deal"}
PLAIN_IDS = {"callback", "nudge"}  # the web app looks for these; each plays once a round, so needs no number
NOISES = moves.words("हम्म हम उम्म आ ओ ओह हाँ जी अच्छा hmm hm um uh ah oh haan ji accha")


@dataclass(frozen=True)
class Heard:
    text: str
    start_ms: int
    end_ms: int

    def __add__(self, later: "Heard") -> "Heard":
        return Heard(f"{self.text} {later.text}", self.start_ms, later.end_ms)


class Trouble(Exception):
    """The round can't go on. The reason is "crowded" or "lost"."""


class VoiceFailed(Exception):
    pass


def new_words(heard: str, sellers_line: str) -> int:
    """How many real words were heard that are not the seller's own voice coming back through the mic."""
    line = moves.words(sellers_line)
    ignored = NOISES | (NUMBER_WORDS if any(word.isdecimal() for word in line) else set())
    return sum(
        1 for word in moves.words(heard) - ignored
        if not any(own.startswith(word) for own in line)  # live text can stop in the middle of a word
    )


class RoundManager:
    def __init__(
        self,
        send_json: Callable[[dict], Awaitable[None]],
        send_audio: Callable[[bytes], Awaitable[None]],
        level: int,
        first_ever: bool,
    ):
        self.send_json = send_json
        self.send_audio = send_audio
        self.character = characters.load(LEVELS[level])
        self.first_ever = first_ever and level == 1
        first = self.character["first_price"]
        if self.first_ever:
            self.mood, secret, rules = "cheerful", FIRST_SECRET, FIRST_ROUND
        else:
            self.mood = random.choice(list(self.character["moods"]))
            secret, rules = round(first * random.choice(SECRET_SHARES)), RULES[self.mood]
        self.game = Round(first, secret, rules, self.character["price_step"])
        self.feel = self.character["moods"][self.mood]

        self.id = uuid.uuid4().hex
        self.mic: asyncio.Queue[bytes] = asyncio.Queue()
        self.mic_sent = 0  # bytes passed to Saaras
        self.lines: asyncio.Queue[Heard] = asyncio.Queue()
        self.words = asyncio.Event()  # the player is saying something
        self.interrupted = asyncio.Event()
        self.played = asyncio.Event()
        self.speaking = ""  # the seller's line while it is playing
        self.talked_over = ""  # the seller's line that the current utterance began under
        self.line_id = ""
        self.lines_spoken = 0
        self.last_line = ""
        self.recent: list[str] = []
        self.nudged = False
        self.moment: tuple[Heard, str] | None = None

    # From the browser

    def hear(self, frame: bytes) -> None:
        if 0 < len(frame) <= MAX_FRAME and len(frame) % 2 == 0:
            self.mic.put_nowait(frame)

    def playback_done(self, line_id: str) -> None:
        if line_id == self.line_id:
            self.played.set()

    async def run(self) -> None:
        playing = asyncio.create_task(self._play())
        listening = asyncio.create_task(self._listen())
        try:
            await asyncio.wait({playing, listening}, timeout=ROUND_SECONDS, return_when=asyncio.FIRST_COMPLETED)
            if playing.done():
                playing.result()
            elif listening.done():
                listening.result()
            else:
                self.game.leave()
                await self._reveal()
        except Trouble as trouble:
            await self.send_json({"type": "trouble", "reason": str(trouble)})
        finally:
            playing.cancel()
            listening.cancel()
            await asyncio.gather(playing, listening, return_exceptions=True)

    # Listening

    async def _listen(self) -> None:
        for _ in range(2):  # one reconnect, with the round kept
            offset_ms = self.mic_sent // 32
            try:
                async with sarvam.listen(["last price"]) as ears:
                    sending = asyncio.create_task(self._send_mic(ears))
                    try:
                        async for event in ears:
                            self._on_event(event, offset_ms)
                    finally:
                        sending.cancel()
            except Exception as error:
                if "rate limit" in str(error).lower():
                    raise Trouble("crowded") from None
                logging.warning("Listening stopped: %s", type(error).__name__)
        raise Trouble("lost")

    async def _send_mic(self, ears) -> None:
        while True:
            frame = await self.mic.get()
            await ears.send_realtime_audio_input(RealtimeAudioInput(audio=base64.b64encode(frame).decode()))
            self.mic_sent += len(frame)

    def _on_event(self, event, offset_ms: int) -> None:
        if event.event == "vad.speech_start":
            self.talked_over = self.speaking
        elif event.event == "transcript.partial":
            self._on_words(event.text)
        elif event.event == "transcript.final" and self._on_words(event.text):
            timed = event.words or []
            start = timed[0].start if timed else 0
            end = timed[-1].end if timed else 0
            self.lines.put_nowait(Heard(event.text, offset_ms + int(start * 1000), offset_ms + int(end * 1000)))
        elif event.event == "error":
            logging.warning("Saaras: %s", event.code)
            if event.is_fatal:
                raise RuntimeError(event.code)

    def _on_words(self, text: str) -> bool:
        """Take in live or final text. False if it is noise or the seller's own voice."""
        if self.game.outcome:
            return False
        if self.speaking:
            self.talked_over = self.speaking
        if not moves.words(text) or new_words(text, self.talked_over) < (2 if self.speaking else bool(self.talked_over)):
            return False
        self.words.set()
        if self.speaking:
            self.interrupted.set()
        return True

    # Playing

    async def _play(self) -> None:
        await self.send_json({"type": "round_started", "item": self.character["item"], "first_price": self.game.first})
        await self._speak("greeting", clips.greeting(self.character, self.mood), ready=True)
        if self.first_ever:
            await self._hint("Try: {SAY}", "Bhaiya, 40 mein do.")
        while not self.game.outcome:
            heard, move = await self._understand(await self._next_line())
            moment = self.game.key_moment
            had_walked = self.game.walked
            result = self.game.play(move)
            if result.outcome == "left":
                break
            before = self.last_line
            await self._answer(result, heard, new_moment=self.game.key_moment != moment)
            if result.outcome == "deal":
                self.last_line = before
            elif self.first_ever and result.reaction == "lower" and not had_walked:
                await self._hint("Now say {SAY}", "Rehne do, bhaiya.")
        await self._reveal()

    async def _next_line(self) -> Heard:
        while True:
            await self._enter("choice" if self.game.choosing else "waiting")
            if not self.nudged:
                try:
                    await asyncio.wait_for(self.words.wait(), NUDGE_SECONDS)
                except TimeoutError:
                    self.nudged = True
                    await self._speak("nudge", clips.NUDGE, ready=True)
                    if not self.first_ever:
                        await self._hint("You could say: {SAY}", "Thoda zyada hai, bhaiya.")
                    continue
            try:
                heard = await asyncio.wait_for(self.lines.get(), LINE_SECONDS)
            except TimeoutError:  # The words never became a line.
                self.words.clear()
                continue
            await self._enter("player_talking")
            return heard

    async def _understand(self, heard: Heard) -> tuple[Heard, moves.Move]:
        """Judge the line. If the player carries on before that is done, judge the whole of it."""
        while True:
            self.words.clear()
            used = self.game.reasons
            judging = asyncio.create_task(moves.read(heard.text, self.character["id"], used))
            carrying_on = asyncio.create_task(self.words.wait())
            await asyncio.wait({judging, carrying_on}, return_when=asyncio.FIRST_COMPLETED)
            if not carrying_on.done():
                carrying_on.cancel()
                return heard, judging.result()
            judging.cancel()
            try:
                heard += await asyncio.wait_for(self.lines.get(), NUDGE_SECONDS)
            except TimeoutError:
                pass

    async def _answer(self, result: Result, heard: Heard, new_moment: bool) -> None:
        if result.reaction == "call_back":
            text = self.feel["lines"]["call_back"].replace("{PRICE}", format_price(result.price))
            opening = clips.call_back_opening(self.character, self.mood)
        else:
            text, _ = await reply(self.character, self.mood, result, heard.text, self.recent, self.id)
            opening = ""
        self.recent += [f'Customer: "{heard.text}"', f'You: "{text}"']
        if new_moment and self.game.key_moment not in ("never_walked_away", "took_first_price"):
            self.moment = (heard, text)
        fallback = clips.fallback(self.character, self.mood, result.reaction)
        await self._speak(LINE_IDS.get(result.reaction, result.reaction), text, opening=opening, fallback=fallback)

    # Speaking

    async def _speak(self, name: str, text: str, *, opening: str = "", fallback: str = "", ready: bool = False) -> None:
        """Say one line, until the browser has played it or the player talks over it."""
        self.lines_spoken += 1
        self.line_id = name if name in PLAIN_IDS else f"{name}-{self.lines_spoken}"
        self.played.clear()
        self.interrupted.clear()
        self.words.clear()
        self.last_line = text
        sound = self._clip(text) if ready else self._sound(text, opening, fallback)
        talking = asyncio.create_task(self._send_line(self.line_id, sound))
        stopping = asyncio.create_task(self.interrupted.wait())
        try:
            await asyncio.wait({talking, stopping}, return_when=asyncio.FIRST_COMPLETED)
            if talking.done():
                talking.result()
            else:
                await self.send_json({"type": "stop_audio"})
        finally:
            self.speaking = ""
            talking.cancel()
            stopping.cancel()
            await asyncio.gather(talking, stopping, return_exceptions=True)

    async def _send_line(self, line_id: str, sound: AsyncIterator[tuple[str, bytes]]) -> None:
        size, started = 0, 0.0
        async for text, audio in sound:
            if not self.speaking:
                self.speaking = text
                started = time.monotonic()
                await self.send_json({"type": "line_started", "line_id": line_id, "text": text})
                await self._enter("seller_talking")
            if audio:
                await self.send_audio(audio)
                size += len(audio)
        await self.send_json({"type": "line_ended", "line_id": line_id})
        left = started + size / (sarvam.VOICE_RATE * 2) - time.monotonic()
        try:
            await asyncio.wait_for(self.played.wait(), max(0, left) + 3)
        except TimeoutError:
            logging.warning("The browser never said it finished playing a line")

    async def _sound(self, text: str, opening: str, fallback: str) -> AsyncIterator[tuple[str, bytes]]:
        """Caption and audio. If Bulbul fails twice, a clip made in advance."""
        if opening:
            async for part in self._clip(opening):
                yield text, part[1]
        try:
            async for audio in self._voice(text.removeprefix(opening)):
                yield text, audio
        except VoiceFailed:
            async for part in self._clip(fallback):
                yield part

    async def _clip(self, text: str) -> AsyncIterator[tuple[str, bytes]]:
        try:
            audio = await asyncio.wait_for(clips.get(text, self.character, self.mood), VOICE_SECONDS)
        except Exception as error:
            logging.warning("A clip is missing: %s", type(error).__name__)
            audio = b""
        yield text, audio

    async def _voice(self, text: str) -> AsyncIterator[bytes]:
        for _ in range(2):
            stream = sarvam.speak(text, self.character["speaker"], self.feel)
            try:
                first = await asyncio.wait_for(anext(stream), VOICE_SECONDS)
            except Exception as error:
                logging.warning("Bulbul failed: %s", type(error).__name__)
                continue
            yield first
            try:
                async for audio in stream:
                    yield audio
            except Exception as error:  # Part of the line has been heard, so starting again would repeat it.
                logging.warning("Bulbul stopped early: %s", type(error).__name__)
            return
        raise VoiceFailed

    # Screen

    async def _enter(self, phase: str) -> None:
        await self.send_json({"type": "state", "current_price": self.game.shown, "phase": phase})

    async def _hint(self, text: str, say: str) -> None:
        await self.send_json({"type": "hint", "text": text, "say": say})

    async def _reveal(self) -> None:
        game = self.game
        moment: dict = {"kind": game.key_moment, "steps": [self._step("seller", self.last_line)]}
        if self.moment:
            heard, answer = self.moment
            if game.key_moment == "overpaid":
                answer = f"Would have taken ₹{format_price(game.would_have_taken)}"
            seconds = max(0, heard.end_ms - heard.start_ms) / 1000
            moment["steps"] = [self._step("you", heard.text, seconds), self._step("seller", answer)]
            if heard.end_ms > heard.start_ms:
                moment["clip"] = {"start_ms": max(0, heard.start_ms - 200), "end_ms": heard.end_ms + 200}
        await self.send_json({"type": "round_ended", "reveal": {
            "outcome": game.outcome,
            "first_price": game.first,
            "secret_price": game.secret,
            "final_price": game.paid,
            "mood": self.mood,
            "stars": game.stars,
            "key_moment": moment,
        }})

    @staticmethod
    def _step(who: str, text: str, seconds: float = 0) -> dict:
        return {"who": who, "text": text, "seconds": round(seconds or 0.9 + len(text) * 0.045, 2)}
