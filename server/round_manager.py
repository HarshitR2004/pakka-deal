"""Runs one round: listens to the player, asks the engine for a price and speaks the reply.

It talks to the browser through two functions, so tests can run a round without a network.
"""

import asyncio
import base64
import copy
import logging
import random
import time
import uuid
from collections.abc import AsyncIterator, Awaitable, Callable
from dataclasses import replace

from sarvamai import RealtimeAudioInput
from sarvamai.types import DictateAudioInput

import characters
import clips
import moves
import sarvam
import say_again
from engine import FIRST_ROUND, RULES, Result, Round
from replies import NUMBER_WORDS, format_price, mentions, reply

LEVELS = {1: "sabzi_seller", 2: "jacket_seller", 3: "auto_driver", 4: "phone", 5: "landlord", 6: "hr"}

NUDGE_SECONDS = 6
LINE_SECONDS = 20
VOICE_SECONDS = 3
ROUND_SECONDS = 240  # an open tab must not use up credits for ever, and Vercel cuts a connection at 300
AGAIN_SECONDS = 30  # to start saying a line again
ASKS = ("offer", "reason", "both")
MAX_FRAME = 16000

LINE_IDS = {"call_back": "callback", "let_go": "no_deal"}
PLAIN_IDS = {"callback", "nudge"}  # the web app looks for these; each plays once a round, so needs no number
NOISES = moves.words("हम्म हम उम्म आ ओ ओह हाँ जी अच्छा hmm hm um uh ah oh haan ji accha")


class Trouble(Exception):
    """The round can't go on. The reason is "crowded" or "lost"."""


class VoiceFailed(Exception):
    pass


def new_words(heard: str, sellers_line: str, language: dict | None = None) -> int:
    """How many real words were heard that are not the seller's own voice coming back through the mic."""
    line = moves.words(sellers_line)
    priced = any(word.isdecimal() for word in line)
    ignored = NOISES | (NUMBER_WORDS if priced else set())
    numbers = ""
    if language and "noises" in language:
        ignored |= moves.words(language["noises"]) | (moves.words(language["number_words"]) if priced else set())
        numbers = language["number_starts"] if priced else ""
    return sum(
        1 for word in moves.words(heard) - ignored
        if not any(own.startswith(word) for own in line) and not mentions(word, numbers)  # live text can stop in the middle of a word
    )


class RoundManager:
    def __init__(
        self,
        send_json: Callable[[dict], Awaitable[None]],
        send_audio: Callable[[bytes], Awaitable[None]],
        level: int,
        first_ever: bool,
        before: say_again.Before | None = None,  # set when the player says one line of an earlier round again
        language: str = characters.HINDI,
    ):
        self.send_json = send_json
        self.send_audio = send_audio
        self.level = level
        self.before = before
        self.code = before.language if before else language
        self.character = characters.load(LEVELS[level], self.code)
        self.first_round = self.character.get("first_round") if first_ever else None
        first = self.character["first_price"]
        if self.first_round:
            self.mood, secret, rules = "cheerful", self.first_round["secret_price"], FIRST_ROUND
        else:
            self.mood = random.choice(list(self.character["moods"]))
            secret, rules = random.choice(self.character["secret_prices"]), RULES[self.mood]
        self.game = Round(first, secret, rules, self.character["price_step"], self.character.get("up", False))
        self.recent: list[str] = []
        if before:
            self.first_round, self.mood = None, before.mood
            self.game, self.recent = before.fresh()
        self.feel = self.character["moods"][self.mood]

        self.id = uuid.uuid4().hex
        self.mic: asyncio.Queue[bytes] = asyncio.Queue()
        self.lines: asyncio.Queue[str] = asyncio.Queue()
        self.words = asyncio.Event()  # the player is saying something
        self.interrupted = asyncio.Event()
        self.played = asyncio.Event()
        self.speaking = ""  # the seller's line while it is playing
        self.talked_over = ""  # the seller's line that the current utterance began under
        self.line_id = ""
        self.lines_spoken = 0
        self.last_line = ""
        self.nudged = False
        self.moment: tuple[str, str] | None = None
        self.taken: tuple[str, str] | None = None  # the offer that was higher than the seller needed
        self.hesitant: dict[int, tuple[say_again.Before, str, str]] = {}  # by place in game.hesitant_asks
        self.phase = "seller_talking"
        self.opened = False  # the opening price has been spoken
        self.playing: asyncio.Task | None = None
        self.bought = False
        self.cut_off = False  # the button was pressed while the seller was talking
        self.over = False

    # From the browser

    def hear(self, frame: bytes) -> None:
        if 0 < len(frame) <= MAX_FRAME and len(frame) % 2 == 0:
            self.mic.put_nowait(frame)

    def playback_done(self, line_id: str) -> None:
        if line_id == self.line_id:
            self.played.set()

    async def buy(self, price: object) -> None:
        """The button. Closes the deal at the price shown, even if the player pressed just before it came down."""
        if self.before or self.over or self.game.outcome or self.bought or not self.playing:
            return
        if self.opened and type(price) is int and price in range(min(self.game.first, self.game.shown), max(self.game.first, self.game.shown) + 1):
            self.bought = True
            self.cut_off = bool(self.speaking)
            self.playing.cancel()
        else:
            await self._enter(self.phase)

    async def run(self) -> None:
        self.playing = playing = asyncio.create_task(self._say_again() if self.before else self._play())
        listening = asyncio.create_task(self._listen())
        try:
            await asyncio.wait({playing, listening}, timeout=ROUND_SECONDS, return_when=asyncio.FIRST_COMPLETED)
            if self.bought:
                listening.cancel()
                await asyncio.gather(playing, listening, return_exceptions=True)
                await self._close()
            elif playing.done():
                playing.result()
            elif listening.done():
                listening.result()
            elif self.before:
                await self._again_ended(False, self.before.game.shown)
            else:
                self.over = True
                self.game.leave()
                await self._reveal()
        except Trouble as trouble:
            await self.send_json({"type": "trouble", "reason": str(trouble)})
        finally:
            for task in (playing, listening):
                task.cancel()
            await asyncio.gather(playing, listening, return_exceptions=True)

    async def _close(self) -> None:
        """The button was pressed. A reply that was still being prepared has not touched the price."""
        if self.cut_off:
            await self.send_json({"type": "stop_audio"})
        last_line = self.last_line
        result = self.game.buy()
        if self.game.key_moment == "overpaid":
            self.moment = self.taken
        text = self.feel["lines"]["accept"].replace("{PRICE}", format_price(result.price))
        await self._speak("accept", text, fallback=clips.fallback(self.character, self.mood, "accept"))
        self.last_line = last_line
        await self._reveal()

    # Listening

    async def _listen(self) -> None:
        for _ in range(2):  # one reconnect, with the round kept
            try:
                async with sarvam.dictate(self.code) if self.before else sarvam.listen(self.character["keyterms"], self.code) as ears:
                    sending = asyncio.create_task(self._send_mic(ears))
                    try:
                        async for event in ears:
                            self._on_event(event)
                    finally:
                        sending.cancel()
            except Exception as error:
                if "rate limit" in str(error).lower():
                    raise Trouble("crowded") from None
                logging.warning("Listening stopped: %s", type(error).__name__)
        raise Trouble("lost")

    async def _send_mic(self, ears) -> None:
        while True:
            audio = base64.b64encode(await self.mic.get()).decode()
            if self.before:
                await ears.send_audio(DictateAudioInput(audio=audio))
            else:
                await ears.send_realtime_audio_input(RealtimeAudioInput(audio=audio))

    def _on_event(self, event) -> None:
        if event.event == "vad.speech_start":
            self.talked_over = self.speaking
        elif event.event == "transcript.partial":
            self._on_words(event.text)
        elif event.event == "transcript.final" and self._on_words(event.text):
            self.lines.put_nowait(event.text)
        elif event.event == "error":
            logging.warning("%s: %s", "Dictate" if self.before else "Saaras", event.code)
            if event.is_fatal:
                raise RuntimeError(event.code)

    def _on_words(self, text: str) -> bool:
        """Take in live or final text. False if it is noise or the seller's own voice."""
        if self.game.outcome:
            return False
        if self.speaking:
            self.talked_over = self.speaking
        if not moves.words(text) or new_words(text, self.talked_over, self.character["language"]) < (2 if self.speaking else bool(self.talked_over)):
            return False
        self.words.set()
        if self.speaking:
            self.interrupted.set()
        return True

    # Playing

    async def _play(self) -> None:
        await self.send_json({"type": "round_started", "item": self.character["item"], "first_price": self.game.first, "leave": self.character["language"]["leave"]})
        await self._speak("greeting", clips.greeting(self.character, self.mood), ready=True)
        self.opened = True
        if self.first_round:
            await self._hint("try", "Try: {SAY}", self.first_round["offer_hint"])
        while not self.game.outcome:
            heard, move = await self._understand(await self._next_line())
            had_walked = self.game.walked
            result = await self._respond(heard, move)
            if result.outcome == "left":
                break
            if result.outcome:
                continue
            if result.reaction in ("your_call", "agree") or (self.first_round and result.reaction == "call_back"):
                await self._hint("buy", f"Press Buy for ₹{format_price(result.price)}", "")
            elif self.game.waiting:  # asking again without hesitating still earns the rest
                await self._hint("now", "Now say {SAY}", self._firm(self.game.waiting.move))
            elif self.first_round and result.reaction == "lower" and not had_walked:
                await self._hint("now", "Now say {SAY}", self.first_round["walk_away_hint"])
        await self._reveal()

    async def _say_again(self) -> None:
        """One line, answered from just before the hesitant ask. The finished round and its stars don't change."""
        start = self.game.shown
        await self._enter("waiting")
        try:
            await asyncio.wait_for(self.words.wait(), AGAIN_SECONDS)
            heard = await asyncio.wait_for(self.lines.get(), LINE_SECONDS)
        except TimeoutError:
            return await self._again_ended(False, start)
        await self._enter("player_talking")
        heard, move = await self._understand(heard)
        asking = move.kind in ASKS
        if asking:
            await self._respond(heard, self.before.as_first_asked(move))
        else:
            await self._answer(Result("chat" if move.kind == "small_talk" else "ask_again", start), heard, tone=move.tone)
        await self._enter("waiting")
        await self._again_ended(asking and not move.hesitant, self.game.shown)

    async def _again_ended(self, firm: bool, price: int) -> None:
        await self.send_json({"type": "say_again_ended", "firm": firm, "price": price})

    async def _next_line(self) -> str:
        while True:
            await self._enter("choice" if self.game.choosing else "waiting")
            if not self.nudged:
                try:
                    await asyncio.wait_for(self.words.wait(), NUDGE_SECONDS)
                except TimeoutError:
                    self.nudged = True
                    await self._speak("nudge", clips.nudge(self.character), ready=True)
                    if not self.first_round:
                        await self._hint("could", "You could say: {SAY}", self._firm(self.game.waiting.move) if self.game.waiting else self.character["hint"])
                    continue
            try:
                heard = await asyncio.wait_for(self.lines.get(), LINE_SECONDS)
            except TimeoutError:  # The words never became a line.
                self.words.clear()
                continue
            await self._enter("player_talking")
            return heard

    async def _understand(self, heard: str) -> tuple[str, moves.Move]:
        """Judge the line. If the player carries on before that is done, judge the whole of it."""
        while True:
            self.words.clear()
            used = self.game.reasons
            judging = asyncio.create_task(moves.read(heard, self.character, used, self.game.shown))
            carrying_on = asyncio.create_task(self.words.wait())
            try:
                await asyncio.wait({judging, carrying_on}, return_when=asyncio.FIRST_COMPLETED)
                if not carrying_on.done():
                    return heard, judging.result()
            finally:
                judging.cancel()
                carrying_on.cancel()
            try:
                heard += " " + await asyncio.wait_for(self.lines.get(), NUDGE_SECONDS)
            except TimeoutError:
                pass

    async def _respond(self, heard: str, move: moves.Move) -> Result:
        """Answer one line. The new price counts only once the seller starts to say it, so the button can still stop it."""
        before, game = self.game, copy.deepcopy(self.game)
        result = game.play(move)
        if result.outcome == "left":
            self.game = game
            return result

        def begin(text: str) -> None:
            if self.bought or self.over:
                raise asyncio.CancelledError
            self.game = game
            if game.key_moment not in (before.key_moment, "never_walked_away", "took_first_price"):
                self.moment = (heard, text)
            if game.would_have_taken != before.would_have_taken:
                self.taken = (heard, text)
            if len(game.hesitant_asks) > len(before.hesitant_asks):
                unplayed = say_again.Before(self.level, self.mood, before, list(self.recent), language=self.code)
                self.hesitant[len(before.hesitant_asks)] = (unplayed, heard, text)

        await self._answer(result, heard, move.hesitant, begin, move.tone)
        return result

    async def _answer(self, result: Result, heard: str, hesitant: bool = False, begin: Callable[[str], None] | None = None, tone: str | None = None) -> None:
        if result.reaction == "call_back":
            text = self.feel["lines"]["call_back"].replace("{PRICE}", format_price(result.price))
            opening = clips.call_back_opening(self.character, self.mood)
        else:
            text, _ = await reply(self.character, self.mood, result, heard, self.recent, self.id, hesitant, tone)
            opening = ""
        fallback = clips.fallback(self.character, self.mood, result.reaction)
        name = LINE_IDS.get(result.reaction, result.reaction)
        await self._speak(name, text, opening=opening, fallback=fallback, begin=lambda: begin and begin(text))
        self.recent += [f'Customer: "{heard}"', f'You: "{text}"']

    # Speaking

    async def _speak(
        self, name: str, text: str, *, opening: str = "", fallback: str = "", ready: bool = False,
        begin: Callable[[], None] = lambda: None,
    ) -> None:
        """Say one line, until the browser has played it or the player talks over it."""
        self.lines_spoken += 1
        self.line_id = name if name in PLAIN_IDS else f"{name}-{self.lines_spoken}"
        self.played.clear()
        self.interrupted.clear()
        self.words.clear()
        sound = self._clip(text) if ready else self._sound(text, opening, fallback)
        talking = asyncio.create_task(self._send_line(self.line_id, sound, begin))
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

    async def _send_line(self, line_id: str, sound: AsyncIterator[tuple[str, bytes]], begin: Callable[[], None]) -> None:
        size, started = 0, 0.0
        async for text, audio in sound:
            if not self.speaking:
                begin()
                self.speaking = text
                if line_id != "nudge":
                    self.last_line = text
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
            stream = sarvam.speak(text, self.character["speaker"], self.feel, sarvam.VOICE_RATE, self.code)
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
        self.phase = phase
        await self.send_json({"type": "state", "current_price": self.game.shown, "phase": phase})

    async def _hint(self, kind: str, text: str, say: str) -> None:
        await self.send_json({"type": "hint", "kind": kind, "text": text, "say": say})

    def _firm(self, ask: moves.Move) -> str:
        """The same ask, polite and firm. It never puts a price in the player's mouth."""
        if ask.amount is None:
            return self.character["firm_request"]
        return self.character["firm_ask"].replace("{PRICE}", format_price(ask.amount))

    async def _reveal(self) -> None:
        self.over = True
        game = self.game
        moment: dict = {"kind": game.key_moment, "steps": self._steps(self.last_line)}
        if self.moment:
            heard, answer = self.moment
            if game.key_moment == "overpaid":
                answer = f"Would have {'given' if game.up else 'taken'} ₹{format_price(game.would_have_taken)}"
            moment["steps"] = self._steps(answer, heard)
        costly = max(self.hesitant, key=lambda place: game.hesitant_asks[place].lost, default=None)
        if costly is not None and game.hesitant_asks[costly].lost > 0 and game.key_moment != "offended":
            ask = game.hesitant_asks[costly]
            before, heard, answer = self.hesitant[costly]
            moment = {
                "kind": "hesitant",
                "steps": self._steps(answer, heard),
                "lost": ask.lost,
                "say": self._firm(ask.move),
                "again_id": say_again.keep(replace(before, ask=ask.move)),
            }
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
    def _steps(answer: str, heard: str = "") -> list[dict]:
        """What was said: the player's line, if there was one, and the seller's answer."""
        said = [{"who": "you", "text": heard}] if heard else []
        return [*said, {"who": "seller", "text": answer}]
