import random
import unittest
from fractions import Fraction
from itertools import product

from engine import FIRST_ROUND, RULES, Move, Round, stars_for

WALK = Move("walk_away")
ACCEPT = Move("accept")


def offer(amount):
    return Move("offer", amount=amount)


def reason(strength=3, kind="budget", repeated=False):
    return Move("reason", strength=strength, reason_type=kind, repeated=repeated)


def play(rules, *moves, first=1200, secret=700):
    game = Round(first, secret, rules)
    return game, [game.play(move) for move in moves]


def won(rules, *moves):
    game, _ = play(rules, *moves)
    return round(float((1200 - game.price) / 500 * 100), 1)


class BalanceTable(unittest.TestCase):
    def check(self, moves, cheerful, hurried, grumpy):
        got = [won(RULES[mood], *moves) for mood in ("cheerful", "hurried", "grumpy")]
        self.assertEqual(got, [cheerful, hurried, grumpy])

    def test_every_row(self):
        self.check([], 0, 0, 0)
        self.check([offer(400)], 50, 40, 8)
        self.check([offer(400), WALK], 75, 82, 72.4)
        self.check([reason(3), WALK], 75, 74.8, 82)
        self.check([reason(2), WALK], 68.8, 73.6, 79)
        self.check([reason(1), WALK], 62.5, 72.4, 76)
        self.check([offer(400), reason(3), WALK], 82.8, 40, 79.3)


class WorkedExamples(unittest.TestCase):
    def test_first_round(self):
        game, results = play(FIRST_ROUND, offer(40), WALK, ACCEPT, first=80, secret=50)
        self.assertEqual([r.price for r in results], [65, 56, 56])
        self.assertEqual((game.outcome, game.stars, game.key_moment), ("deal", 3, "walk_away_worked"))

    def test_hurried_jacket(self):
        game, results = play(RULES["hurried"], offer(500), WALK, ACCEPT)
        self.assertEqual([r.price for r in results], [1000, 790, 790])
        self.assertEqual(game.stars, 3)


class Stars(unittest.TestCase):
    def test_boundaries(self):
        self.assertEqual(stars_for(1200, 700, 800), 3)
        self.assertEqual(stars_for(1200, 700, Fraction(800001, 1000)), 2)
        self.assertEqual(stars_for(1200, 700, 900), 2)
        self.assertEqual(stars_for(1200, 700, 901), 1)
        self.assertEqual(stars_for(1200, 700, 1200), 0)


class Rules(unittest.TestCase):
    def test_repeated_reason_changes_nothing_and_uses_no_ask(self):
        game, results = play(RULES["cheerful"], reason(), reason(repeated=True))
        self.assertEqual([r.reaction for r in results], ["lower", "hold"])
        self.assertEqual((results[0].price, game.asks), (results[1].price, 1))

    def test_repeated_offer_changes_nothing_and_uses_no_ask(self):
        game, results = play(RULES["cheerful"], offer(500), offer(500), offer(450))
        self.assertEqual([r.reaction for r in results], ["lower", "hold", "hold"])
        self.assertEqual(game.asks, 1)

    def test_only_the_new_half_of_both_counts(self):
        again = Move("both", amount=500, strength=3, reason_type="budget", repeated=True)
        game, _ = play(RULES["cheerful"], again)
        self.assertEqual(game.price, play(RULES["cheerful"], offer(500))[0].price)

    def test_both_averages_after_strength(self):
        game, _ = play(RULES["hurried"], Move("both", amount=500, strength=1, reason_type="budget"))
        self.assertEqual(game.price, 1200 - 500 * Fraction(40, 100) * Fraction(60, 100))

    def test_two_insults_end_the_round(self):
        game, results = play(RULES["cheerful"], offer(349), offer(100))
        self.assertEqual([r.reaction for r in results], ["warn", "send_off"])
        self.assertEqual((game.outcome, game.stars, game.key_moment), ("offended", 0, "offended"))
        self.assertEqual(play(RULES["cheerful"], offer(350))[1][0].reaction, "lower")

    def test_one_ask_too_many_freezes_the_price(self):
        game, results = play(RULES["hurried"], offer(500), offer(600), offer(700), WALK)
        self.assertEqual([r.reaction for r in results], ["lower", "last_price", "last_price", "let_go"])
        self.assertEqual({r.price for r in results}, {1000})
        self.assertEqual(game.key_moment, "asked_too_much")

    def test_walk_away_is_half_as_strong_with_nothing_said_first(self):
        self.assertEqual(play(RULES["hurried"], WALK)[1][0].price, 1025)

    def test_second_walk_away_leads_to_a_spoken_choice(self):
        for answer, reaction, outcome in (
            (ACCEPT, "accept", "deal"),
            (WALK, "let_go", "left"),
            (Move("refuse"), "let_go", "left"),
            (offer(750), "go_back", None),
        ):
            game, results = play(RULES["cheerful"], offer(500), WALK, WALK, answer)
            self.assertEqual([r.reaction for r in results][1:], ["call_back", "let_go", reaction])
            self.assertEqual(game.outcome, outcome)
            self.assertEqual(results[1].price, results[3].price)

    def test_generous_offer_is_taken_and_remembered(self):
        game, results = play(RULES["hurried"], offer(1100))
        self.assertEqual((results[0].reaction, results[0].price), ("accept", 1100))
        self.assertEqual((game.key_moment, game.would_have_taken), ("overpaid", 1000))

    def test_offer_above_the_price_pays_only_the_price(self):
        self.assertEqual(play(RULES["cheerful"], offer(5000))[1][0].price, 1200)

    def test_small_talk_and_unclear_change_nothing(self):
        game, results = play(RULES["grumpy"], Move("small_talk"), Move("unclear"), Move("refuse"))
        self.assertEqual([r.reaction for r in results], ["chat", "ask_again", "ask_again"])
        self.assertEqual((game.price, game.asks), (1200, 0))

    def test_nothing_after_the_end(self):
        game, _ = play(RULES["cheerful"], ACCEPT)
        self.assertEqual(game.key_moment, "took_first_price")
        with self.assertRaises(ValueError):
            game.play(WALK)


class RoundedPrices(unittest.TestCase):
    def play(self, *moves):
        game = Round(1200, 700, RULES["cheerful"], step=10)
        return game, [game.play(move) for move in moves]

    def test_shown_price_rounds_up_and_stars_stay_exact(self):
        game, results = self.play(reason(2), WALK, ACCEPT)  # 1012.5, then 856.25
        self.assertEqual([r.price for r in results], [1020, 860, 860])
        self.assertEqual((game.price, game.stars), (Fraction(3425, 4), 2))

    def test_nobody_pays_more_than_they_offered(self):
        self.assertEqual(self.play(reason(2), offer(1015))[1][1].price, 1015)
        self.assertEqual(self.play(offer(985))[1][0].price, 985)

    def test_overpaying_is_judged_against_the_spoken_price(self):
        # The exact next price is 957.8125, spoken as 960.
        vague = Move("reason", None, 1, "other")
        self.assertIsNone(self.play(vague, offer(960))[0].would_have_taken)
        self.assertEqual(self.play(vague, offer(990))[0].would_have_taken, 960)


class ManyRounds(unittest.TestCase):
    def test_price_stays_between_secret_and_first(self):
        rng = random.Random(1)
        for _ in range(20000):
            first = rng.randint(50, 2000)
            secret = rng.randint(first // 2, first * 7 // 10)
            game = Round(first, secret, rng.choice([FIRST_ROUND, *RULES.values()]), step=rng.choice([1, 10]))
            before = game.price
            while not game.outcome and rng.random() < 0.9:
                game.play(Move(
                    rng.choice(["offer", "reason", "both", "walk_away", "small_talk", "unclear", "refuse", "accept"]),
                    rng.randint(1, first), rng.choice([1, 2, 3]), "other", rng.random() < 0.3,
                ))
                self.assertLessEqual(game.price, before)
                before = game.price
            self.assertGreaterEqual(game.price, secret)

    def test_no_plan_wins_three_stars_in_every_mood(self):
        moves = [None, reason(1), reason(2), reason(3), WALK]
        for plan in product(range(5), repeat=5):
            results = []
            for rules in RULES.values():
                game, asked = Round(1200, 700, rules), 0
                for step in plan:
                    asked += 1
                    game.play(offer(350 + asked) if step == 0 else moves[step])
                    if game.choosing:
                        break
                results.append(stars_for(1200, 700, game.price))
            self.assertLess(min(results), 3, plan)


if __name__ == "__main__":
    unittest.main()
