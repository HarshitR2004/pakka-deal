"""The levels with big amounts, and the one where the price goes up."""

import asyncio
import unittest
from unittest.mock import AsyncMock, patch

import amounts
import characters
import moves
from engine import RULES, Move, Round
from replies import reply
from engine import Result

FIRST, SECRET, STEP = 600_000, 750_000, 5_000


def ask(amount, strength=None):
    return Move("both" if strength else "offer", amount=amount, strength=strength, reason_type="experience" if strength else None)


def reason(kind="experience", strength=3, **more):
    return Move("reason", strength=strength, reason_type=kind, **more)


def salary(*said, mood="cheerful"):
    game = Round(FIRST, SECRET, RULES[mood], STEP, True)
    return game, [game.play(move) for move in said]


class GoingUp(unittest.TestCase):
    def test_reasons_raise_the_offer_and_it_never_falls(self):
        kinds = ("another_offer", "experience", "skills", "results", "market_pay")
        for mood in RULES:
            game, results = salary(*(reason(kind) for kind in kinds), mood=mood)
            prices = [FIRST, *(result.price for result in results)]
            self.assertEqual(prices, sorted(prices), mood)
            self.assertGreater(prices[-1], FIRST)
            self.assertLessEqual(prices[-1], SECRET)

    def test_shown_offers_round_down_to_the_step(self):
        for strength in (1, 2, 3):
            game, (result,) = salary(reason(strength=strength))
            self.assertEqual(result.price % STEP, 0)
            self.assertLessEqual(result.price, game.price)
            self.assertLess(game.price - result.price, STEP)

    def test_asking_for_less_keeps_the_offer(self):
        game, results = salary(reason(), ask(FIRST - 50_000))
        self.assertGreaterEqual(results[1].price, results[0].price)
        self.assertGreaterEqual(game.buy().price, results[0].price)

    def test_buy_closes_at_the_offer_she_has_just_raised(self):
        game, results = salary(reason())
        self.assertEqual(game.buy().price, results[0].price)

    def test_she_agrees_to_a_number_within_reach(self):
        game, results = salary(reason())
        near = results[-1].price + STEP
        self.assertEqual((game.play(ask(near)).price, game.shown), (near, near))

    def test_two_outrageous_asks_end_it(self):
        _, results = salary(ask(SECRET * 3 // 2 + 1), ask(SECRET * 2))
        self.assertEqual([result.reaction for result in results], ["warn", "send_off"])
        self.assertEqual(salary(ask(SECRET * 3 // 2))[1][0].reaction == "warn", False)

    def test_a_shy_request_wins_less(self):
        firm, shy = salary(reason())[0].price, salary(reason(hesitant=True))[0].price
        self.assertTrue(FIRST <= shy < firm)

    def test_an_insult_alone_wins_nothing(self):
        _, (result,) = salary(Move("reason", strength=1, reason_type="other", tone="rude"))
        self.assertEqual(result.price, FIRST)


class Amounts(unittest.TestCase):
    def test_written_out(self):
        for said, number in (
            ("12 thousand", 12000), ("12k", 12000), ("12,000", 12000), ("साढ़े 11 हज़ार", 11500), ("7 lakh", 700000), ("6.5 lakh", 650000), ("साढ़े 6 लाख", 650000),
            ("6 lakh 50 thousand", 650000), ("6 and a half lakh", 650000), ("7.5 லட்சம்", 750000), ("10 ஆயிரத்துக்கு", 10000), ("7,00,000", 700000), ("10 thousand 500", 10500),
        ):
            self.assertEqual(int(amounts.write_out(said).split()[0]), number, said)

    def judged(self, seller, line, offer, **form):
        form = {"move": "offer", "amount": None, "strength": None, "reason_type": None, "repeated": False, "rude": False, "hesitant": False} | form
        moves._judged.clear()
        with patch("sarvam.judge", AsyncMock(return_value=form)):
            return asyncio.run(moves.read(line, characters.load(seller, "en-IN"), [], offer))

    def test_small_numbers_take_the_scale_only_when_plausible(self):
        self.assertEqual(self.judged("phone", "Could you do 11, brother dear", 12000, amount=11).amount, 11000)
        self.assertEqual(self.judged("hr", "I want at least 7", 600000, amount=7).amount, 700000)
        self.assertEqual(self.judged("phone", "How about 2 for this one here", 12000, amount=2).kind, "unclear")
        self.assertEqual(self.judged("landlord", "I will stay 11 months for sure", 18000, move="reason", strength=3, reason_type="buying_more").amount, None)

    def test_percent_and_monthly_pay(self):
        self.assertEqual(self.judged("hr", "Give me 10% more", 650000, amount=10).amount, 715000)
        self.assertEqual(self.judged("hr", "I want 60,000 a month", 600000, amount=60000).kind, "unclear")

    def test_a_thousand_after_digits(self):
        self.assertEqual(self.judged("phone", "Maybe 10 thousand? But it's fine if not.", 12000, amount=10000).amount, 10000)

    def test_hr_asks_for_the_yearly_figure_with_a_prepared_line(self):
        for code in characters.LANGUAGES:
            seller = characters.load("hr", code)
            with patch("sarvam.act") as act:
                text, acted = asyncio.run(reply(seller, "hurried", Result("ask_again", FIRST), "60,000", [], "r"))
            act.assert_not_called()
            self.assertEqual((text, acted), (seller["moods"]["hurried"]["lines"]["ask_again"], False))
