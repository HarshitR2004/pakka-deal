import asyncio
import logging
import unittest
from contextlib import asynccontextmanager
from types import SimpleNamespace as Event
from unittest.mock import patch

from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

import clips
import main
import moves
import round_manager
from engine import RULES, Round
from round_manager import RoundManager, new_words

SHOP = "सामने वाली दुकान 900 में दे रही है"
FORM = {"move": "reason", "amount": None, "strength": 3, "reason_type": "cheaper_elsewhere", "repeated": False, "rude": False}


class FakeEars:
    """Stands in for Saaras. Each connection gets the same queue of events."""

    def __init__(self):
        self.events = asyncio.Queue()
        self.connections = 0
        self.audio = 0

    @asynccontextmanager
    async def listen(self, _):
        self.connections += 1
        yield self

    async def send_realtime_audio_input(self, _):
        self.audio += 1

    def __aiter__(self):
        return self

    async def __anext__(self):
        event = await self.events.get()
        if isinstance(event, Exception):
            raise event
        return event

    def start(self):
        self.events.put_nowait(Event(event="vad.speech_start"))

    def partial(self, text):
        self.events.put_nowait(Event(event="transcript.partial", text=text))

    def final(self, text, start=1.0, end=2.0):
        words = [Event(start=start, end=end)] if text else []
        self.events.put_nowait(Event(event="transcript.final", text=text, words=words))

    def say(self, text, **times):
        self.start()
        self.partial(text)
        self.final(text, **times)


class RoundTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.ears = FakeEars()
        self.sent = []
        self.audio = []
        self.on_message = lambda message: None
        self.auto_play = True
        self.voice_works = True
        self.judged = []
        moves._judged.clear()
        for target, fake in (
            ("sarvam.listen", self.ears.listen), ("sarvam.judge", self.judge), ("sarvam.act", self.act),
            ("sarvam.speak", self.speak), ("clips.get", self.clip),
        ):
            patcher = patch(target, fake)
            patcher.start()
            self.addCleanup(patcher.stop)

    async def judge(self, _, line, __):
        self.judged.append(line)
        return FORM

    async def act(self, _, turn, __):
        return ""  # so every reply is the prepared line

    async def speak(self, text, *_):
        if not self.voice_works:
            raise ConnectionError
        yield b"\0\0" * 24

    async def clip(self, text, *_):
        return f"clip:{text}".encode()

    async def send_json(self, message):
        self.sent.append(message)
        if message["type"] == "line_ended" and self.auto_play:
            self.round.playback_done(message["line_id"])
        self.on_message(message)

    async def send_audio(self, audio):
        self.audio.append(audio)

    def start(self, level=1, first_ever=True, mood=None, secret=None):
        self.round = RoundManager(self.send_json, self.send_audio, level, first_ever)
        if mood:
            seller = self.round.character
            self.round.mood, self.round.feel = mood, seller["moods"][mood]
            self.round.game = Round(seller["first_price"], secret, RULES[mood], seller["price_step"])
        return self.round

    def script(self, *lines):
        """Say one line each time it is the player's turn."""
        left = list(lines)

        def on_message(message):
            if message["type"] == "state" and message["phase"] in ("waiting", "choice") and left:
                self.ears.say(left.pop(0), start=10 - len(left), end=11 - len(left))

        self.on_message = on_message

    async def play(self, *lines, **how):
        self.start(**how)
        self.script(*lines)
        await asyncio.wait_for(self.round.run(), 5)
        return self.sent[-1]["reveal"]

    def spoken(self):
        return [message["line_id"].split("-")[0] for message in self.sent if message["type"] == "line_started"]

    def prices(self):
        seen = []
        for message in self.sent:
            if message["type"] == "state" and message["current_price"] not in seen[-1:]:
                seen.append(message["current_price"])
        return seen


class WholeRounds(RoundTest):
    async def test_guided_first_round(self):
        reveal = await self.play("भैया, 40 में दे दो।", "रहने दो, भैया।", "ठीक है")
        self.assertEqual(self.spoken(), ["greeting", "lower", "callback", "accept"])
        self.assertEqual(self.prices(), [80, 65, 56])
        self.assertEqual([m["say"] for m in self.sent if m["type"] == "hint"], ["Bhaiya, 40 mein do.", "Rehne do, bhaiya."])
        moment = reveal.pop("key_moment")
        self.assertEqual(reveal, {
            "outcome": "deal", "first_price": 80, "secret_price": 50, "final_price": 56, "mood": "cheerful", "stars": 3,
        })
        self.assertEqual(moment["kind"], "walk_away_worked")
        self.assertEqual([step["text"] for step in moment["steps"]], ["रहने दो, भैया।", "अरे, सुनिए! सुनिए तो! 56 में ले जाइए।"])
        self.assertEqual(moment["clip"], {"start_ms": 8800, "end_ms": 10200})

    async def test_messages_follow_the_contract(self):
        await self.play("40 में दे दो", "ठीक है")
        kinds = [message["type"] for message in self.sent]
        self.assertEqual(kinds[:5], ["round_started", "line_started", "state", "line_ended", "hint"])
        self.assertEqual((kinds[-1], kinds.count("round_ended")), ("round_ended", 1))
        self.assertNotIn("heard", kinds)
        ids = [message["line_id"] for message in self.sent if message["type"] == "line_started"]
        self.assertEqual(len(ids), len(set(ids)))

    async def test_secret_and_mood_stay_hidden_until_the_end(self):
        await self.play(SHOP, "ठीक है", level=2, first_ever=False, mood="grumpy", secret=673)
        before = repr(self.sent[:-1])
        self.assertNotIn("673", before)
        self.assertNotIn("grumpy", before)
        self.assertNotIn("secret", before)

    async def test_jacket_prices_are_rounded_to_ten(self):
        reveal = await self.play(SHOP, "रहने दो", "पक्का", level=2, first_ever=False, mood="grumpy", secret=673)
        self.assertEqual(self.prices(), [1200, 990, 770])  # exactly 989.2, then 767.86
        self.assertEqual((reveal["final_price"], reveal["stars"]), (770, 3))

    async def test_choice_is_answered_by_voice(self):
        for answer, outcome, final in (("ठीक है", "deal", 1030), ("रहने दो", "left", None), ("नहीं", "left", None)):
            self.sent.clear()
            reveal = await self.play("रहने दो", "रहने दो", answer, level=2, first_ever=False, mood="hurried", secret=700)
            self.assertIn("choice", [m.get("phase") for m in self.sent])
            self.assertEqual(self.spoken()[:3], ["greeting", "callback", "no_deal"])
            self.assertEqual((reveal["outcome"], reveal["final_price"]), (outcome, final))

    async def test_staying_after_the_choice_repeats_the_price(self):
        await self.play("रहने दो", "रहने दो", SHOP, "ठीक है", level=2, first_ever=False, mood="hurried", secret=700)
        self.assertEqual(self.spoken(), ["greeting", "callback", "no_deal", "go_back", "accept"])

    async def test_two_insults(self):
        reveal = await self.play("1 रुपये में दे दो", "10 में दे दो")
        self.assertEqual((reveal["outcome"], reveal["final_price"], reveal["key_moment"]["kind"]), ("offended", None, "offended"))
        self.assertEqual(self.spoken()[1:], ["warn", "send_off"])

    async def test_overpaying_shows_the_lost_price(self):
        reveal = await self.play("1100 में दे दो", level=2, first_ever=False, mood="hurried", secret=700)
        self.assertEqual(reveal["key_moment"]["steps"][1]["text"], "Would have taken ₹1,000")
        self.assertEqual(reveal["final_price"], 1100)

    async def test_first_price_has_nothing_to_replay(self):
        moment = (await self.play("ठीक है"))["key_moment"]
        self.assertEqual(moment["kind"], "took_first_price")
        self.assertNotIn("clip", moment)
        self.assertEqual([step["who"] for step in moment["steps"]], ["seller"])


class Turns(RoundTest):
    async def until(self, wanted):
        async with asyncio.timeout(3):
            while not wanted():
                await asyncio.sleep(0.001)

    def phase(self):
        return next((m["phase"] for m in reversed(self.sent) if m["type"] == "state"), None)

    async def running(self):
        task = asyncio.create_task(self.round.run())
        self.addAsyncCleanup(self.stop, task)
        return task

    @staticmethod
    async def stop(task):
        task.cancel()
        await asyncio.gather(task, return_exceptions=True)

    async def test_nudge_comes_once_and_never_changes_the_price(self):
        self.start(level=2, first_ever=False, mood="cheerful", secret=700)
        with patch.object(round_manager, "NUDGE_SECONDS", 0.02):
            await self.running()
            await self.until(lambda: "nudge" in self.spoken())
            await asyncio.sleep(0.1)
        self.assertEqual(self.spoken(), ["greeting", "nudge"])
        self.assertIn("nudge", [m.get("line_id") for m in self.sent])
        self.assertEqual(self.prices(), [1200])
        self.assertEqual(self.round.game.asks, 0)

    async def test_nudge_waits_for_playback_and_for_a_speaking_player(self):
        self.auto_play = False
        self.start()
        with patch.object(round_manager, "NUDGE_SECONDS", 0.05):
            await self.running()
            await asyncio.sleep(0.15)
            self.assertEqual(self.spoken(), ["greeting"])
            self.round.playback_done("greeting-1")
            await self.until(lambda: self.phase() == "waiting")
            self.ears.partial("भैया")
            await asyncio.sleep(0.15)
            self.assertEqual(self.spoken(), ["greeting"])

    async def test_echo_is_dropped_and_two_new_words_interrupt(self):
        self.auto_play = False
        self.start()
        await self.running()
        await self.until(lambda: self.phase() == "seller_talking")
        self.ears.start()
        self.ears.partial("टमाटर देखिए एकदम ला")
        self.ears.partial("टमाटर देखिए एकदम लाल अस्सी रुपये किलो भैया")
        await asyncio.sleep(0.03)
        self.assertNotIn("stop_audio", [m["type"] for m in self.sent])
        self.ears.partial("भैया चालीस में दे")
        await self.until(lambda: any(m["type"] == "stop_audio" for m in self.sent))
        await self.until(lambda: self.phase() == "waiting")
        self.ears.final("भैया, 40 में दे दो")
        await self.until(lambda: "lower" in self.spoken())

    async def test_late_echo_is_dropped_after_the_line_ends(self):
        self.auto_play = False
        self.start()
        await self.running()
        await self.until(lambda: self.phase() == "seller_talking")
        self.ears.start()
        await asyncio.sleep(0.01)
        self.round.playback_done("greeting-1")
        await self.until(lambda: self.phase() == "waiting")
        self.ears.final("एकदम लाल 80 रुपये किलो")
        await asyncio.sleep(0.03)
        self.assertEqual((self.phase(), self.judged), ("waiting", []))

    async def test_noise_does_nothing(self):
        self.start()
        await self.running()
        await self.until(lambda: self.phase() == "waiting")
        self.ears.say("")
        self.ears.say("...")
        await asyncio.sleep(0.03)
        self.assertEqual(self.spoken(), ["greeting"])

    async def test_a_line_said_in_two_parts_is_judged_whole(self):
        async def slow(_, line, __):
            self.judged.append(line)
            await asyncio.sleep(0.1)
            return FORM

        self.start()
        with patch("sarvam.judge", slow):
            await self.running()
            await self.until(lambda: self.phase() == "waiting")
            self.ears.say("भैया सामने वाले के यहाँ", start=1, end=2)
            await self.until(lambda: self.judged)
            self.ears.say("60 का मिल रहा है", start=2.5, end=3)
            await self.until(lambda: "lower" in self.spoken())
        self.assertIn("भैया सामने वाले के यहाँ 60 का मिल रहा है", self.judged[-1])
        self.assertEqual(self.round.game.asks, 1)


class Failures(RoundTest):
    def setUp(self):
        logging.disable(logging.CRITICAL)
        self.addCleanup(logging.disable, logging.NOTSET)

    async def test_bulbul_failing_plays_a_prepared_clip(self):
        self.voice_works = False
        reveal = await self.play("40 में दे दो", "रहने दो", "ठीक है")
        self.assertEqual((reveal["final_price"], reveal["stars"]), (56, 3))
        heard = [audio.decode() for audio in self.audio]
        self.assertIn("clip:दाम सामने लिखा है, देख लीजिए।", heard)
        self.assertIn("clip:पक्का! ये आपके हुए।", heard)

    async def test_one_reconnect_keeps_the_round_and_the_clip_times(self):
        self.start()
        self.round.mic_sent = 32000 * 5  # five seconds already sent on the first connection
        self.ears.events.put_nowait(ConnectionError("gone"))
        self.script("40 में दे दो", "रहने दो", "ठीक है")
        await asyncio.wait_for(self.round.run(), 5)
        self.assertEqual(self.ears.connections, 2)
        self.assertEqual(self.sent[-1]["reveal"]["key_moment"]["clip"]["start_ms"], 5000 + 9000 - 200)

    async def test_trouble(self):
        for error, reason in ((ConnectionError("gone"), "lost"), (ConnectionError("Rate limit exceeded"), "crowded")):
            self.start()
            self.ears.events = asyncio.Queue()
            for _ in range(2):
                self.ears.events.put_nowait(error)
            await asyncio.wait_for(self.round.run(), 5)
            self.assertEqual(self.sent[-1], {"type": "trouble", "reason": reason})

    async def test_a_round_left_open_ends(self):
        self.start()
        with patch.object(round_manager, "ROUND_SECONDS", 0.05):
            await self.round.run()
        self.assertEqual(self.sent[-1]["reveal"]["outcome"], "left")

    async def test_bad_frames_are_ignored(self):
        self.start()
        for frame in (b"", b"123", bytes(20000), bytes(3200)):
            self.round.hear(frame)
        self.assertEqual(self.round.mic.qsize(), 1)


class Words(unittest.TestCase):
    def test_new_words(self):
        line = "ठीक है, 1,000। पैक करूँ?"
        self.assertEqual(new_words("ठीक है हज़ार पैक कर", line), 0)
        self.assertEqual(new_words("हाँ जी अच्छा", line), 0)
        self.assertEqual(new_words("नहीं भैया 800", line), 3)


class Server(unittest.TestCase):
    GOOD = {"origin": "http://localhost:3000"}

    def setUp(self):
        async def nothing(_):
            pass

        patcher = patch.object(clips, "prepare", nothing)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.browser = TestClient(main.app)

    def test_other_sites_are_refused(self):
        for headers in ({}, {"origin": "https://example.com"}, {"origin": "http://localhost:3000.example.com"}):
            with self.assertRaises(WebSocketDisconnect), self.browser.websocket_connect("/ws/round", headers=headers):
                pass

    def test_crowded(self):
        with patch.object(main, "open_rounds", {1, 2, 3}):
            with self.browser.websocket_connect("/ws/round", headers=self.GOOD) as socket:
                self.assertEqual(socket.receive_json(), {"type": "trouble", "reason": "crowded"})

    def test_bad_first_message_closes_the_socket(self):
        for text in ("hello", "[]", '{"type": "say"}', '{"type": "start_round", "level": 3, "first_ever": false}'):
            with self.browser.websocket_connect("/ws/round", headers=self.GOOD) as socket:
                socket.send_text(text)
                with self.assertRaises(WebSocketDisconnect):
                    socket.receive_json()
        self.assertEqual(main.open_rounds, set())


if __name__ == "__main__":
    unittest.main()
