import asyncio
import logging
import time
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
import say_again
from engine import RULES, Round
from round_manager import RoundManager, new_words

BUY = "the button"
SHOP = "सामने वाली दुकान 900 में दे रही है"
FORM = {"move": "reason", "amount": None, "strength": 3, "reason_type": "cheaper_elsewhere", "repeated": False, "rude": False}


class FakeEars:
    """Stands in for Saaras and Dictate. Each connection gets the same queue of events."""

    def __init__(self):
        self.events = asyncio.Queue()
        self.connections = 0
        self.dictated = []  # the language of each connection to Dictate
        self.audio = 0

    @asynccontextmanager
    async def listen(self, *_):
        self.connections += 1
        yield self

    def dictate(self, language):
        self.dictated.append(language)
        return self.listen()

    async def send_realtime_audio_input(self, _):
        self.audio += 1

    async def send_audio(self, _):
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

    def final(self, text):
        self.events.put_nowait(Event(event="transcript.final", text=text))

    def say(self, text):
        self.start()
        self.partial(text)
        self.final(text)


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
            ("sarvam.listen", self.ears.listen), ("sarvam.dictate", self.ears.dictate), ("sarvam.judge", self.judge), ("sarvam.act", self.act),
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
                line = left.pop(0)
                if line is BUY:
                    self.pressing = asyncio.create_task(self.round.buy(message["current_price"]))
                else:
                    self.ears.say(line)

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
        reveal = await self.play("भैया, 40 में दे दो।", "रहने दो, भैया।", BUY)
        self.assertEqual(self.spoken(), ["greeting", "lower", "callback", "accept"])
        self.assertEqual(self.prices(), [80, 65, 56])
        self.assertEqual([m["say"] for m in self.sent if m["type"] == "hint"], ["भैया, 40 में दे दो।", "रहने दो, भैया।", ""])
        self.assertEqual([m["text"] for m in self.sent if m["type"] == "hint"][-1], f"Press Buy for ₹{self.prices()[-1]}")
        moment = reveal.pop("key_moment")
        self.assertEqual(reveal, {
            "outcome": "deal", "first_price": 80, "secret_price": 50, "final_price": 56, "mood": "cheerful", "stars": 3,
        })
        self.assertEqual(moment["kind"], "walk_away_worked")
        self.assertEqual([step["text"] for step in moment["steps"]], ["रहने दो, भैया।", "अरे, सुनिए! सुनिए तो! 56 में ले जाइए।"])

    async def test_messages_follow_the_contract(self):
        await self.play("40 में दे दो", BUY)
        kinds = [message["type"] for message in self.sent]
        self.assertEqual(kinds[:5], ["round_started", "line_started", "state", "line_ended", "hint"])
        self.assertEqual((kinds[-1], kinds.count("round_ended")), ("round_ended", 1))
        self.assertNotIn("heard", kinds)
        ids = [message["line_id"] for message in self.sent if message["type"] == "line_started"]
        self.assertEqual(len(ids), len(set(ids)))

    async def test_secret_and_mood_stay_hidden_until_the_end(self):
        await self.play(SHOP, BUY, level=2, first_ever=False, mood="grumpy", secret=673)
        before = repr(self.sent[:-1])
        self.assertNotIn("673", before)
        self.assertNotIn("grumpy", before)
        self.assertNotIn("secret", before)

    async def test_jacket_prices_are_rounded_to_ten(self):
        reveal = await self.play(SHOP, "रहने दो", BUY, level=2, first_ever=False, mood="grumpy", secret=673)
        self.assertEqual(self.prices(), [1200, 990, 770])  # exactly 989.2, then 767.86
        self.assertEqual((reveal["final_price"], reveal["stars"]), (770, 3))

    async def test_choice_is_answered_by_voice(self):
        for answer, outcome, final in ((BUY, "deal", 1030), ("रहने दो", "left", None), ("नहीं", "left", None)):
            self.sent.clear()
            reveal = await self.play("रहने दो", "रहने दो", answer, level=2, first_ever=False, mood="hurried", secret=700)
            self.assertIn("choice", [m.get("phase") for m in self.sent])
            self.assertEqual(self.spoken()[:3], ["greeting", "callback", "no_deal"])
            self.assertEqual((reveal["outcome"], reveal["final_price"]), (outcome, final))

    async def test_staying_after_the_choice_repeats_the_price(self):
        await self.play("रहने दो", "रहने दो", SHOP, BUY, level=2, first_ever=False, mood="hurried", secret=700)
        self.assertEqual(self.spoken(), ["greeting", "callback", "no_deal", "go_back", "accept"])

    async def test_two_insults(self):
        reveal = await self.play("1 रुपये में दे दो", "10 में दे दो")
        self.assertEqual((reveal["outcome"], reveal["final_price"], reveal["key_moment"]["kind"]), ("offended", None, "offended"))
        self.assertEqual(self.spoken()[1:], ["warn", "send_off"])

    async def test_overpaying_shows_the_lost_price(self):
        reveal = await self.play("1100 में दे दो", BUY, level=2, first_ever=False, mood="hurried", secret=700)
        self.assertEqual(reveal["key_moment"]["steps"][1]["text"], "Would have taken ₹1,000")
        self.assertEqual(reveal["final_price"], 1100)

    async def test_auto_driver_round(self):
        reveal = await self.play("200 में चलो", "रहने दो", BUY, level=3, first_ever=True, mood="hurried", secret=180)
        self.assertEqual(self.prices(), [300, 255, 205])  # exactly 252, then 201.6
        self.assertEqual(self.sent[0], {"type": "round_started", "item": "Ride to the station", "first_price": 300, "leave": "रहने दो"})
        self.assertEqual((reveal["final_price"], reveal["stars"], reveal["mood"]), (205, 3, "hurried"))

    async def test_seller_holds_when_rounding_hides_the_discount(self):
        # Exactly 1120, then 1114: both are shown as 1120.
        await self.play(SHOP, "600 में दे दो", BUY, level=2, first_ever=False, mood="grumpy", secret=1000)
        self.assertEqual(self.spoken()[1:], ["lower", "firm", "accept"])

    async def test_level_three_has_no_guided_round(self):
        seen = set()
        for _ in range(60):
            manager = RoundManager(self.send_json, self.send_audio, 3, True)
            self.assertIsNone(manager.first_round)
            self.assertIn(manager.game.secret, (170, 180, 190))
            seen.add(manager.mood)
        self.assertEqual(seen, {"hurried", "grumpy"})

    async def test_first_price_shows_only_the_seller(self):
        moment = (await self.play(BUY))["key_moment"]
        self.assertEqual(moment["kind"], "took_first_price")
        self.assertEqual([step["who"] for step in moment["steps"]], ["seller"])


UNSURE = {**FORM, "strength": 1, "reason_type": "other", "hesitant": True}
SHY = "थोड़ा कम हो सकता है क्या?"
SHY_OFFER = "200... नहीं तो कोई बात नहीं"


class Button(RoundTest):
    """Only the button closes a deal."""

    JACKET = dict(level=2, first_ever=False, mood="hurried", secret=700)

    def closed(self, price):
        """The one deal, at this price, with nothing after the press that would switch the button back on."""
        ended = [m for m in self.sent if m["type"] == "round_ended"]
        self.assertEqual(len(ended), 1)
        self.assertIs(ended[0], self.sent[-1])
        self.assertEqual((ended[0]["reveal"]["outcome"], ended[0]["reveal"]["final_price"]), ("deal", price))
        self.assertEqual(self.spoken().count("accept"), 1)
        after = self.sent[self.pressed_at:]
        self.assertEqual({m["phase"] for m in after if m["type"] == "state"}, {"seller_talking"})
        self.assertEqual({m["current_price"] for m in after if m["type"] == "state"}, {price})
        return ended[0]["reveal"]

    async def press(self, price):
        self.pressed_at = len(self.sent)
        await self.round.buy(price)

    async def run_until(self, ready, *lines, **how):
        """Play until ready() is true, then hand over to the test with the round still going."""
        self.start(**(how or self.JACKET))
        self.script(*lines)
        self.running = asyncio.create_task(self.round.run())
        self.addCleanup(self.running.cancel)
        async with asyncio.timeout(3):
            while not ready():
                await asyncio.sleep(0)

    def turns(self, phase):
        return sum(m["type"] == "state" and m["phase"] == phase for m in self.sent)

    async def finish(self):
        await asyncio.wait_for(self.running, 3)

    async def test_while_it_is_the_players_turn(self):
        await self.run_until(lambda: self.turns("waiting"))
        await self.press(1200)
        await self.finish()
        self.assertEqual(self.closed(1200)["key_moment"]["kind"], "took_first_price")
        self.assertNotIn({"type": "stop_audio"}, self.sent)

    async def test_while_the_seller_is_talking(self):
        self.auto_play = False
        await self.run_until(lambda: self.spoken())
        self.round.playback_done(self.round.line_id)
        await self.run_until_reply()
        await self.press(1000)
        await self.finish_playing()
        self.assertEqual(self.sent[self.pressed_at], {"type": "stop_audio"})
        self.closed(1000)

    async def run_until_reply(self):
        self.ears.say("800 में दे दो")
        async with asyncio.timeout(3):
            while "lower" not in self.spoken() or self.sent[-1]["type"] != "line_ended":
                await asyncio.sleep(0)

    async def finish_playing(self):
        self.auto_play = True
        await self.finish()

    async def test_while_the_player_is_talking(self):
        await self.run_until(lambda: self.turns("waiting"))
        self.ears.start()
        self.ears.partial("800 में")
        await asyncio.sleep(0.01)
        await self.press(1200)
        await self.finish()
        self.closed(1200)

    async def test_while_the_line_is_being_judged_or_acted(self):
        for step in ("judge", "act"):
            started, cancelled = asyncio.Event(), []

            async def stuck(*_):
                started.set()
                try:
                    await asyncio.sleep(60)
                except asyncio.CancelledError:
                    cancelled.append(step)
                    raise

            self.sent.clear()
            moves._judged.clear()
            line = "ये देखिए, सामने वाली दुकान पर तो सस्ता मिल रहा है" if step == "judge" else "800 में दे दो"
            with patch(f"sarvam.{step}", stuck):
                await self.run_until(started.is_set, line)
                await self.press(1200)
                await self.finish()
            self.assertEqual(cancelled, [step])
            self.closed(1200)  # the discount being prepared never counts
            self.assertEqual(self.round.game.asks, 0)

    async def test_in_the_choice_after_the_last_price(self):
        await self.run_until(lambda: self.turns("choice"), "रहने दो", "रहने दो")
        price = self.prices()[-1]
        await self.press(price)
        await self.finish()
        self.closed(price)

    async def test_a_press_just_before_the_price_came_down(self):
        await self.run_until(lambda: self.turns("waiting") == 2, "800 में दे दो")
        await self.press(1200)
        await self.finish()
        self.closed(1000)

    async def test_wrong_presses_change_nothing(self):
        self.auto_play = False
        await self.run_until(lambda: self.spoken())
        await self.press(1200)  # the opening price has not been heard yet
        self.assertEqual(self.sent[-1], {"type": "state", "current_price": 1200, "phase": "seller_talking"})
        self.auto_play = True
        self.round.playback_done(self.round.line_id)
        while not self.turns("waiting"):
            await asyncio.sleep(0)
        for price in (1199, 0, -5, 1201, 10**9, 1200.0, "1200", True, None, [1200]):
            seen = len(self.sent)
            await self.press(price)
            self.assertEqual(self.sent[seen:], [{"type": "state", "current_price": 1200, "phase": "waiting"}], price)
        self.assertIsNone(self.round.game.outcome)
        await self.press(1200)
        await self.finish()
        self.closed(1200)

    async def test_a_second_press_does_nothing(self):
        await self.run_until(lambda: self.turns("waiting"))
        await self.press(1200)
        at = self.pressed_at
        for price in (1200, 5):
            await self.round.buy(price)
        await self.finish()
        self.pressed_at = at
        self.closed(1200)
        seen = len(self.sent)
        await self.round.buy(1200)
        self.assertEqual(len(self.sent), seen)

    async def test_a_press_during_the_closing_line_or_send_off_does_nothing(self):
        def on_message(message):
            if message["type"] == "line_started" and message["line_id"].startswith(("accept", "send_off")):
                self.again = asyncio.create_task(self.round.buy(1200))

        await self.run_until(lambda: self.turns("waiting"))
        self.on_message = on_message
        await self.press(1200)
        await self.finish()
        self.closed(1200)
        await self.run_until(lambda: self.turns("waiting"))
        self.on_message = on_message
        self.ears.say("1 में दे दो")
        await asyncio.sleep(0.05)
        self.ears.say("2 में दे दो")
        await self.finish()
        self.assertEqual(self.sent[-1]["reveal"]["outcome"], "offended")

    async def test_saying_yes_never_closes_a_deal(self):
        for before, phase in (((), "waiting"), (("800 में दे दो",), "waiting"), (("रहने दो", "रहने दो"), "choice")):
            self.sent.clear()
            turn = len(before) + 1
            await self.run_until(lambda: len(self.spoken()) > turn and self.sent[-1] == {**self.sent[-1], "type": "state", "phase": phase}, *before, "ठीक है")
            price = self.prices()[-1]
            self.assertEqual(self.spoken()[-1], "your_call")
            self.assertIn({"type": "hint", "kind": "buy", "text": f"Press Buy for ₹{price:,}", "say": ""}, self.sent)
            self.assertIsNone(self.round.game.outcome)
            await self.press(price)
            await self.finish()
            self.closed(price)

    async def test_own_offer_accepted_then_pressed(self):
        await self.run_until(lambda: self.turns("waiting") == 2, "1100 में दे दो")
        self.assertEqual((self.spoken()[-1], self.round.game.outcome), ("agree", None))
        self.assertIn({"type": "hint", "kind": "buy", "text": "Press Buy for ₹1,100", "say": ""}, self.sent)
        await self.press(1100)
        await self.finish()
        self.assertEqual(self.closed(1100)["key_moment"]["kind"], "overpaid")

    async def test_out_of_time_without_a_press_is_no_deal(self):
        with patch("round_manager.ROUND_SECONDS", 0.2):
            reveal = await self.play("800 में दे दो", "ठीक है", **self.JACKET)
        self.assertEqual((reveal["outcome"], reveal["final_price"], reveal["stars"]), ("left", None, 0))


class SayAgain(RoundTest):
    AUTO = {"level": 3, "first_ever": False, "secret": 180}

    async def judge(self, _, line, __):
        self.judged.append(line)
        if SHY in line:
            return UNSURE
        if "40... नहीं तो" in line:
            return {**UNSURE, "move": "offer", "amount": 40}
        if SHY_OFFER in line:
            return {**UNSURE, "move": "offer", "amount": 200}
        return {**FORM, "move": "small_talk"} if "मौसम" in line else FORM

    async def again(self, again_id, *lines):
        self.sent.clear()
        self.round = RoundManager(self.send_json, self.send_audio, 3, False, say_again.use(again_id))
        self.script(*lines)
        await asyncio.wait_for(self.round.run(), 5)
        return self.sent[-1]

    async def test_the_costliest_hesitant_ask_is_the_key_moment(self):
        reveal = await self.play(SHY, "रहने दो", BUY, mood="hurried", **self.AUTO)
        moment = reveal["key_moment"]
        self.assertEqual((moment["kind"], moment["lost"], moment["say"]), ("hesitant", 5, "भैया, किराया थोड़ा कम कर दीजिए।"))
        self.assertEqual([step["text"] for step in moment["steps"]][0], SHY)
        self.assertGreaterEqual(len(moment["again_id"]), 20)
        self.assertNotIn("again_id", repr(self.sent[:-1]))

    async def test_the_players_own_offer_is_in_the_suggested_line(self):
        moment = (await self.play(SHY_OFFER, BUY, mood="hurried", **self.AUTO))["key_moment"]
        self.assertEqual((moment["lost"], moment["say"]), (25, "भैया, 200 में चलिए।"))  # 280 shown, 255 if firm

    async def test_repaired_or_firm_or_offended_rounds_keep_their_own_moment(self):
        for lines, kind in (
            ((SHY_OFFER, "200 में चलो", BUY), "never_walked_away"),
            (("200 में चलो", "रहने दो", BUY), "walk_away_worked"),
            ((SHY_OFFER, "1 में चलो", "2 में चलो"), "offended"),
        ):
            moment = (await self.play(*lines, mood="hurried", **self.AUTO))["key_moment"]
            self.assertEqual(moment["kind"], kind)
            self.assertNotIn("again_id", moment)

    async def test_saying_it_firmly_gets_the_firm_price(self):
        reveal = await self.play(SHY_OFFER, BUY, mood="hurried", **self.AUTO)
        before = repr(reveal)
        for _ in range(2):  # every try starts from the same place
            ended = await self.again(reveal["key_moment"]["again_id"], reveal["key_moment"]["say"])
            self.assertEqual(ended, {"type": "say_again_ended", "firm": True, "price": 255})
            states = [(m["phase"], m["current_price"]) for m in self.sent if m["type"] == "state"]
            self.assertEqual(states, [("waiting", 300), ("player_talking", 300), ("seller_talking", 255), ("waiting", 255)])
            self.assertEqual(self.spoken(), ["lower"])
        self.assertEqual(repr(reveal), before)

    async def test_only_the_line_said_again_goes_through_dictate(self):
        moment = (await self.play(SHY_OFFER, BUY, mood="hurried", **self.AUTO))["key_moment"]
        self.assertEqual(self.ears.dictated, [])
        with patch("sarvam.listen", side_effect=AssertionError):
            self.assertTrue((await self.again(moment["again_id"], moment["say"]))["firm"])
        self.assertEqual(self.ears.dictated, ["hi-IN"])

    async def test_the_words_are_judged_before_dictate_tidies_them(self):
        moment = (await self.play(SHY_OFFER, BUY, mood="hurried", **self.AUTO))["key_moment"]
        self.ears.events.put_nowait(Event(event="session.begin"))
        self.ears.events.put_nowait(Event(event="dictation.final", text=moment["say"]))
        self.assertFalse((await self.again(moment["again_id"], SHY_OFFER))["firm"])

    async def test_the_suggested_line_keeps_a_promised_price_when_the_ask_was_a_reason(self):
        moment = (await self.play(SHY, BUY, mood="grumpy", **self.AUTO))["key_moment"]
        self.assertEqual((moment["lost"], moment["say"]), (10, "भैया, किराया थोड़ा कम कर दीजिए।"))
        self.assertEqual((await self.again(moment["again_id"], moment["say"]))["price"], 280)

    async def test_the_hint_is_the_firm_line_while_it_can_still_be_repaired(self):
        self.assertEqual(await self.hints(SHY, "भैया, थोड़ा कम कर दीजिए।", "रहने दो", BUY), ["भैया, थोड़ा कम कर दीजिए।", "रहने दो, भैया।", "Press Buy for ₹59"])
        self.assertEqual(self.prices(), [80, 77, 73, 59])
        self.assertEqual(await self.hints("40... नहीं तो कोई बात नहीं", "40 में दे दो", BUY), ["भैया, 40 में दे दीजिए।", "रहने दो, भैया।"])
        self.assertEqual(await self.hints(SHY, "मौसम अच्छा है", "45 में दे दो", BUY), ["भैया, थोड़ा कम कर दीजिए।"] * 2 + ["रहने दो, भैया।"])
        hints = await self.hints(SHY, "रहने दो", BUY)
        self.assertEqual(hints, ["भैया, थोड़ा कम कर दीजिए।", f"Press Buy for ₹{self.prices()[-1]}"])

    async def hints(self, *lines):
        self.sent.clear()
        await self.play(*lines)
        return [m["say"] or m["text"] for m in self.sent if m["type"] == "hint"][1:]  # after the opening one

    async def test_the_hint_after_a_hesitant_ask_comes_in_any_round(self):
        await self.play(SHY_OFFER, "200 में चलो", BUY, mood="grumpy", **self.AUTO)
        self.assertEqual([m["say"] for m in self.sent if m["type"] == "hint"], ["भैया, 200 में चलिए।"])

    async def test_hesitating_again_and_going_off_topic(self):
        moment = (await self.play(SHY_OFFER, BUY, mood="hurried", **self.AUTO))["key_moment"]
        for line, price, spoken in ((SHY_OFFER, 280, "lower"), ("मौसम अच्छा है", 300, "chat"), ("रहने दो", 300, "ask_again"), ("ठीक है", 300, "ask_again")):
            ended = await self.again(moment["again_id"], line)
            self.assertEqual((ended["firm"], ended["price"], self.spoken()), (False, price, [spoken]), line)

    async def test_nothing_said(self):
        moment = (await self.play(SHY_OFFER, BUY, mood="hurried", **self.AUTO))["key_moment"]
        with patch.object(round_manager, "AGAIN_SECONDS", 0.03):
            ended = await self.again(moment["again_id"])
        self.assertEqual(ended, {"type": "say_again_ended", "firm": False, "price": 300})
        self.assertEqual(self.spoken(), [])

    async def test_it_ends_only_after_the_reply_has_been_played(self):
        moment = (await self.play(SHY_OFFER, BUY, mood="hurried", **self.AUTO))["key_moment"]
        self.auto_play = False
        self.sent.clear()
        self.round = RoundManager(self.send_json, self.send_audio, 3, False, say_again.use(moment["again_id"]))
        self.script(moment["say"])
        running = asyncio.create_task(self.round.run())
        async with asyncio.timeout(3):
            while not any(m["type"] == "line_ended" for m in self.sent):
                await asyncio.sleep(0.001)
        await asyncio.sleep(0.1)
        self.assertEqual(self.sent[-1]["type"], "line_ended")
        self.round.playback_done(self.sent[-1]["line_id"])
        await asyncio.wait_for(running, 3)
        self.assertEqual([m["type"] for m in self.sent[-3:]], ["line_ended", "state", "say_again_ended"])

    async def test_ids_work_on_any_copy_of_the_server_until_they_are_old(self):
        before = say_again.Before(3, "hurried", Round(300, 180, RULES["hurried"], 5), ["ठीक है"])
        with patch.dict("os.environ", SARVAM_API_KEY="one"):
            again_id = say_again.keep(before)
            with patch.object(say_again, "_own_secret", b"another copy"):
                self.assertEqual(say_again.use(again_id), before)
            with patch("time.time", return_value=time.time() + say_again.KEEP_SECONDS + 1):
                self.assertIsNone(say_again.use(again_id))
        with patch.dict("os.environ", SARVAM_API_KEY="two"):
            self.assertIsNone(say_again.use(again_id))

    async def test_changed_or_made_up_ids_are_refused_unread(self):
        again_id = say_again.keep(say_again.Before(3, "hurried", Round(300, 180, RULES["hurried"], 5), []))
        with patch("pickle.loads") as loads:
            for wrong in ("nope", "", None, 5, [], {}, "é", again_id[:-8], again_id[:60] + "AAAA" + again_id[64:]):
                self.assertIsNone(say_again.use(wrong))
        loads.assert_not_called()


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
            self.ears.say("भैया सामने वाले के यहाँ")
            await self.until(lambda: self.judged)
            self.ears.say("60 का मिल रहा है")
            await self.until(lambda: "lower" in self.spoken())
        self.assertIn("भैया सामने वाले के यहाँ 60 का मिल रहा है", self.judged[-1])
        self.assertEqual(self.round.game.asks, 1)


class Failures(RoundTest):
    def setUp(self):
        logging.disable(logging.CRITICAL)
        self.addCleanup(logging.disable, logging.NOTSET)

    async def test_bulbul_failing_plays_a_prepared_clip(self):
        self.voice_works = False
        reveal = await self.play("40 में दे दो", "रहने दो", BUY)
        self.assertEqual((reveal["final_price"], reveal["stars"]), (56, 3))
        heard = [audio.decode() for audio in self.audio]
        self.assertIn("clip:दाम सामने लिखा है, देख लीजिए।", heard)
        self.assertIn("clip:पक्का! ये आपके हुए।", heard)

    async def test_one_reconnect_keeps_the_round(self):
        self.start()
        self.ears.events.put_nowait(ConnectionError("gone"))
        self.script("40 में दे दो", "रहने दो", BUY)
        await asyncio.wait_for(self.round.run(), 5)
        self.assertEqual(self.ears.connections, 2)
        self.assertEqual(self.sent[-1]["reveal"]["final_price"], 56)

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

    def test_the_games_own_address_is_allowed_online(self):
        own = {"origin": "https://game.example", "host": "game.example"}
        self.assertFalse(main.allowed(own["origin"], own["host"]))
        with patch.object(main, "ONLINE", True), patch.object(main, "open_rounds", {1, 2, 3}):
            with self.browser.websocket_connect("/ws/round", headers=own) as socket:
                self.assertEqual(socket.receive_json()["reason"], "crowded")
            for origin in ("https://other.example", "http://game.example", "", "null"):
                self.assertFalse(main.allowed(origin, own["host"]), origin)

    def test_crowded(self):
        with patch.object(main, "open_rounds", {1, 2, 3}):
            with self.browser.websocket_connect("/ws/round", headers=self.GOOD) as socket:
                self.assertEqual(socket.receive_json(), {"type": "trouble", "reason": "crowded"})

    def test_missing_levels_are_refused_without_calling_sarvam(self):
        with patch("sarvam.listen") as listen, patch("sarvam.speak") as speak:
            for level in ("7", "0", "-1", "99", "1.0", "true", "null", '"3"', "[3]"):
                with self.browser.websocket_connect("/ws/round", headers=self.GOOD) as socket:
                    socket.send_text(f'{{"type": "start_round", "level": {level}, "first_ever": true}}')
                    with self.assertRaises(WebSocketDisconnect) as refused:
                        socket.receive_json()
                    self.assertEqual(refused.exception.code, 1008, level)
        listen.assert_not_called()
        speak.assert_not_called()

    def test_say_again_needs_a_known_id_and_frees_its_place(self):
        with patch("sarvam.listen") as listen, patch("sarvam.speak") as speak:
            for text in ('{"type": "say_again"}', '{"type": "say_again", "id": "made-up"}', '{"type": "say_again", "id": [1]}'):
                with self.browser.websocket_connect("/ws/round", headers=self.GOOD) as socket:
                    socket.send_text(text)
                    with self.assertRaises(WebSocketDisconnect) as refused:
                        socket.receive_json()
                    self.assertEqual(refused.exception.code, 1008, text)
        listen.assert_not_called()
        speak.assert_not_called()
        self.assertEqual(main.open_rounds, set())

    def test_leaving_in_the_middle_of_saying_it_again(self):
        again_id = say_again.keep(say_again.Before(3, "hurried", Round(300, 180, RULES["hurried"], 5), []))
        with patch("sarvam.listen", FakeEars().listen):
            with self.browser, self.browser.websocket_connect("/ws/round", headers=self.GOOD) as socket:
                socket.send_json({"type": "say_again", "id": again_id})
                self.assertEqual(socket.receive_json(), {"type": "state", "current_price": 300, "phase": "waiting"})
                self.assertEqual(len(main.open_rounds), 1)
                socket.close()
                # The server must notice by itself. Leaving this block would cancel it.
                deadline = time.monotonic() + 3
                while main.open_rounds and time.monotonic() < deadline:
                    time.sleep(0.01)
                self.assertEqual(main.open_rounds, set())
                time.sleep(0.05)
        self.assertEqual(main.open_rounds, set())

    def test_bad_first_message_closes_the_socket(self):
        for text in ("hello", "[]", '{"type": "say"}', '{"type": "start_round", "first_ever": false}'):
            with self.browser.websocket_connect("/ws/round", headers=self.GOOD) as socket:
                socket.send_text(text)
                with self.assertRaises(WebSocketDisconnect):
                    socket.receive_json()
        self.assertEqual(main.open_rounds, set())


if __name__ == "__main__":
    unittest.main()
