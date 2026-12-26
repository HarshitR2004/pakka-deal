import asyncio
import csv
import random
import unittest
from collections import Counter
from dataclasses import replace
from pathlib import Path
from unittest.mock import AsyncMock, patch

import characters
import moves
import replies
from engine import RULES, Move, Result, Round

LINE = "सामने वाली दुकान 900 में दे रही है"
FORM = {"move": "reason", "amount": None, "strength": 3, "reason_type": "cheaper_elsewhere", "repeated": False, "rude": False}
JACKET = characters.load("jacket_seller")


class Asks(unittest.TestCase):
    def left(self, game):
        return game.rules.asks - game.asks - game.lost_ask

    def test_an_insult_costs_one_ask_and_only_once(self):
        game = Round(1200, 700, RULES["cheerful"])
        rude = Move("small_talk", tone="rude")
        price = game.play(rude).price
        self.assertEqual((price, self.left(game)), (1200, 2))
        game.play(rude)
        self.assertEqual(self.left(game), 2)

    def test_the_last_ask_is_never_taken(self):
        for mood, rules in RULES.items():
            game = Round(1200, 700, rules)
            for amount in (400, 450, 500, 550):
                had = self.left(game)
                game.play(Move("offer", amount=amount, tone="rude"))
                if had > 1:
                    self.assertGreaterEqual(self.left(game), 1, mood)
            hurried = Round(1200, 700, RULES["hurried"])
            hurried.play(Move("small_talk", tone="rude"))
            self.assertEqual(self.left(hurried), 1)

    def test_an_insult_never_changes_the_answer_to_its_own_line(self):
        for mood, rules in RULES.items():
            for move in (Move("offer", amount=600), Move("reason", strength=2, reason_type="budget"), Move("both", 700, 1, "other"), Move("walk_away")):
                self.assertEqual(Round(1200, 700, rules).play(move), Round(1200, 700, rules).play(replace(move, tone="rude")), mood)

    def test_an_insult_alone_earns_no_discount_and_costs_one_ask_in_total(self):
        for insult in (Move("reason", strength=1, reason_type="budget", tone="rude"), Move("reason", strength=3, reason_type="other", tone="rude")):
            for mood, rules in RULES.items():
                game = Round(1200, 700, rules)
                for _ in range(3):
                    self.assertEqual(game.play(insult), Result("firm", 1200), mood)
                self.assertEqual((game.asks, self.left(game), game.reasons), (0, max(1, rules.asks - 1), []), mood)
                self.assertEqual(game.play(Move("offer", amount=600)).reaction, "lower", mood)

    def test_an_insult_does_not_repair_a_hesitant_ask(self):
        game = Round(1200, 700, RULES["cheerful"])
        price = game.play(Move("reason", strength=1, reason_type="other", hesitant=True)).price
        self.assertEqual(game.play(Move("reason", strength=1, reason_type="other", tone="rude")), Result("firm", price))

    def test_a_frustrated_line_changes_no_numbers(self):
        chance = random.Random(1)
        for _ in range(500):
            rules = chance.choice(list(RULES.values()))
            calm, fed_up = Round(1200, 700, rules), Round(1200, 700, rules)
            for _ in range(6):
                move = chance.choice([Move("offer", amount=chance.randint(300, 1100)), Move("reason", strength=2, reason_type="budget"), Move("walk_away"), Move("refuse")])
                self.assertEqual(calm.play(move), fed_up.play(replace(move, tone="frustrated")))
                if calm.outcome:
                    break
            self.assertEqual(calm, fed_up)


class ReadTone(unittest.TestCase):
    def setUp(self):
        moves._judged.clear()

    def read(self, feel, form=FORM, line=LINE):
        async def judge(*_):
            await asyncio.sleep(0.01)  # Prism is the faster of the two
            return form

        with patch("sarvam.judge", judge), patch("sarvam.feel", feel):
            return asyncio.run(moves.read(line, JACKET, []))

    def test_only_a_sure_answer_counts(self):
        for rude, frustrated, tone in ((0.95, 0.1, "rude"), (0.95, 0.95, "rude"), (0.1, 0.9, "frustrated"), (0.89, 0.89, None)):
            moves._judged.clear()
            self.assertEqual(self.read(AsyncMock(return_value={"rude": rude, "frustrated": frustrated})).tone, tone)

    def test_you_never_listen_is_not_answered_with_what_did_you_say(self):
        for feel, kind in ((0.95, "small_talk"), (0.1, "unclear")):
            moves._judged.clear()
            prism = AsyncMock(return_value={"rude": 0, "frustrated": feel})
            move = self.read(prism, {**FORM, "move": "unclear"}, "कितनी बार बोलूँ")
            self.assertEqual(move.kind, kind)

    def test_the_round_carries_on_when_prism_fails(self):
        with self.assertLogs():
            move = self.read(AsyncMock(side_effect=ConnectionError))
        self.assertEqual((move.kind, move.tone), ("reason", None))

    def test_nobody_waits_for_prism(self):
        async def slow(*_):
            await asyncio.sleep(30)

        self.assertEqual((self.read(slow).kind, self.read(slow).tone), ("reason", None))

    def test_the_same_words_keep_their_tone(self):
        first = self.read(AsyncMock(return_value={"rude": 0.95, "frustrated": 0}))
        self.assertEqual(self.read(AsyncMock(return_value={"rude": 0, "frustrated": 0})), first)


class PricesInWords(unittest.TestCase):
    def test_the_judge_is_trusted_when_the_line_has_no_digits(self):
        form = {**FORM, "move": "offer", "amount": 220}
        self.assertEqual(moves.to_move(form, "दो सौ बीस रुपए में चलो"), Move("offer", amount=220))
        self.assertEqual(moves.to_move(form, "200 में चलो ना भैया अब"), Move("unclear"))
        self.assertEqual(moves.to_move({**form, "amount": 2}, "दो पीस लूँगा"), Move("unclear"))


class Actor(unittest.TestCase):
    def test_the_actor_hears_how_the_player_sounded(self):
        for tone in (None, "rude", "frustrated"):
            act = AsyncMock(return_value="")
            with patch("sarvam.act", act):
                asyncio.run(replies.reply(JACKET, "cheerful", Result("lower", 1000), LINE, [], "round", tone=tone))
            turn = act.await_args.args[1]
            self.assertEqual([name for name, note in replies.TONES.items() if note in turn], [tone] if tone else [])


    def test_a_fed_up_player_is_not_told_there_is_no_time_to_chat(self):
        for code in characters.LANGUAGES:
            lines = characters.load("jacket_seller", code)["moods"]["hurried"]["lines"]
            seller = characters.load("jacket_seller", code)
            self.assertEqual(replies.prepared(seller, "hurried", "chat", "", "frustrated"), lines["your_call"])
            self.assertEqual(replies.prepared(seller, "hurried", "chat", ""), lines["chat"])


class Lines(unittest.TestCase):
    def test_the_labelled_lines(self):
        path = Path(moves.__file__).with_name("sentiment_lines.tsv")
        rows = list(csv.DictReader(path.open(encoding="utf-8"), delimiter="\t", quoting=csv.QUOTE_NONE))
        self.assertEqual(Counter(row["label"] for row in rows), {"rude": 20, "frustrated": 18, "neutral": 22})
        self.assertEqual({row["language"] for row in rows}, set(characters.LANGUAGES))


if __name__ == "__main__":
    unittest.main()
