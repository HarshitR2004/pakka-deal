import copy
import random
import unittest
from dataclasses import replace
from fractions import Fraction
from itertools import product

import characters
from engine import FIRST_ROUND, RULES, Move, Round, stars_for

WALK = Move("walk_away")
ACCEPT = Move("accept")
BUY = "the button"


def offer(amount):
    return Move("offer", amount=amount)


def reason(strength=3, kind="budget", repeated=False):
    return Move("reason", strength=strength, reason_type=kind, repeated=repeated)


def act(game, move):
    return game.buy() if move is BUY else game.play(move)


def play(rules, *moves, first=1200, secret=700):
    game = Round(first, secret, rules)
    return game, [act(game, move) for move in moves]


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
        game, results = play(FIRST_ROUND, offer(40), WALK, BUY, first=80, secret=50)
        self.assertEqual([r.price for r in results], [65, 56, 56])
        self.assertEqual((game.outcome, game.stars, game.key_moment), ("deal", 3, "walk_away_worked"))

    def test_hurried_jacket(self):
        game, results = play(RULES["hurried"], offer(500), WALK, BUY)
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
            (BUY, "accept", "deal"),
            (WALK, "let_go", "left"),
            (Move("refuse"), "let_go", "left"),
            (offer(750), "go_back", None),
        ):
            game, results = play(RULES["cheerful"], offer(500), WALK, WALK, answer)
            self.assertEqual([r.reaction for r in results][1:], ["call_back", "let_go", reaction])
            self.assertEqual(game.outcome, outcome)
            self.assertEqual(results[1].price, results[3].price)

    def test_generous_offer_is_taken_and_remembered(self):
        game, results = play(RULES["hurried"], offer(1100), BUY)
        self.assertEqual([(r.reaction, r.price, r.outcome) for r in results], [("agree", 1100, None), ("accept", 1100, "deal")])
        self.assertEqual((game.key_moment, game.would_have_taken), ("overpaid", 1000))

    def test_buying_after_a_better_ask_is_not_overpaying(self):
        game, results = play(RULES["hurried"], offer(1100), WALK, BUY)
        self.assertLess(results[-1].price, 1000)
        self.assertNotEqual(game.key_moment, "overpaid")

    def test_speech_never_closes_a_deal(self):
        for before in ((), (offer(500),), (WALK,), (offer(500), WALK, WALK), (unsure(offer(500)),), (offer(1100),), (reason(3),) * 9):
            game, results = play(RULES["cheerful"], *before)
            state = copy.deepcopy(game)
            for _ in range(3):
                said = game.play(ACCEPT)
                self.assertEqual((said.reaction, said.price, said.outcome), ("your_call", state.shown, None), before)
            self.assertEqual(game, state, before)

    def test_own_offer_at_the_exact_price_stays_the_price(self):
        game = Round(300, 180, RULES["hurried"], step=5)
        game.play(offer(200))  # 252, shown as 255
        exact = game.price
        own = int(exact) + 1
        self.assertLess(own, game.shown)
        self.assertEqual((game.play(offer(own)).reaction, game.shown, game.asks), ("agree", own, 1))
        self.assertEqual((game.play(offer(own + 5)).price, game.play(ACCEPT).price), (own, own))
        self.assertEqual((game.buy().price, game.price), (own, exact))

    def test_nothing_after_the_button(self):
        game, _ = play(RULES["cheerful"], BUY)
        for again in (game.buy, lambda: game.play(offer(500))):
            with self.assertRaises(ValueError):
                again()

    def test_offer_above_the_price_pays_only_the_price(self):
        self.assertEqual(play(RULES["cheerful"], offer(5000))[1][0].price, 1200)

    def test_small_talk_and_unclear_change_nothing(self):
        game, results = play(RULES["grumpy"], Move("small_talk"), Move("unclear"), Move("refuse"))
        self.assertEqual([r.reaction for r in results], ["chat", "ask_again", "ask_again"])
        self.assertEqual((game.price, game.asks), (1200, 0))

    def test_nothing_after_the_end(self):
        game, _ = play(RULES["cheerful"], BUY)
        self.assertEqual(game.key_moment, "took_first_price")
        with self.assertRaises(ValueError):
            game.play(WALK)


class RoundedPrices(unittest.TestCase):
    def play(self, *moves):
        game = Round(1200, 700, RULES["cheerful"], step=10)
        return game, [act(game, move) for move in moves]

    def test_shown_price_rounds_up_and_stars_stay_exact(self):
        game, results = self.play(reason(2), WALK, BUY)  # 1012.5, then 856.25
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


class HoldingFirm(unittest.TestCase):
    def test_discount_lost_in_rounding_is_not_announced(self):
        game = Round(300, 180, RULES["grumpy"], step=10)
        result = game.play(offer(200))
        self.assertEqual((result.reaction, result.price), ("firm", 300))
        self.assertEqual((game.price, game.asks), (Fraction(2904, 10), 1))  # the exact price and the ask still count
        self.assertEqual(game.play(WALK).reaction, "call_back")

    def test_every_seller_says_lower_only_when_the_shown_price_drops(self):
        moves = [offer(None), reason(1), reason(2), reason(3), WALK]
        for name in ("sabzi_seller", "jacket_seller", "auto_driver"):
            seller = characters.load(name)
            for secret, mood, plan in product(seller["secret_prices"], seller["moods"], product(range(5), repeat=4)):
                game = Round(seller["first_price"], secret, RULES[mood], seller["price_step"])
                for count, step in enumerate(plan):
                    before, asks = game.shown, game.asks
                    result = game.play(offer(secret // 2 + 1 + count) if step == 0 else moves[step])
                    if game.outcome:
                        break
                    if result.reaction in ("lower", "call_back"):
                        self.assertLess(result.price, before)
                    elif result.reaction == "firm":
                        self.assertEqual((result.price, game.asks), (before, asks + 1))


def unsure(move):
    return replace(move, hesitant=True)


class Hesitant(unittest.TestCase):
    ASKS = [
        offer(500), offer(1010), reason(1), reason(3), Move("both", amount=500, strength=2, reason_type="budget"),
    ]

    def test_half_now_and_the_rest_when_asked_again(self):
        for mood, ask, step in product(RULES, self.ASKS, (1, 10)):
            firm, once = Round(1200, 700, RULES[mood], step), Round(1200, 700, RULES[mood], step)
            firm.play(ask)
            once.play(unsure(ask))
            if firm.agreed is None:
                self.assertEqual(1200 - once.price, (1200 - firm.price) / 2, (mood, ask))
            if once.agreed is not None:
                self.assertEqual((once.price, once.shown), (firm.price, firm.shown))
                continue
            once.play(ask)
            state = lambda game: (game.price, game.shown, game.outcome or game.asks, game.outcome, game.stars, game.key_moment, game.would_have_taken)
            self.assertEqual(state(once), state(firm), (mood, ask))
            self.assertEqual(once.hesitant_asks[0].lost, 0)

    def test_only_one_repair_and_only_when_firm(self):
        game, results = play(RULES["cheerful"], unsure(offer(500)), unsure(offer(500)), offer(500), offer(500), offer(500))
        self.assertEqual([r.price for r in results], [1075, 1075, 950, 950, 950])
        self.assertEqual([r.reaction for r in results], ["lower", "hold", "lower", "hold", "hold"])
        self.assertEqual(game.asks, 1)

    def test_a_repair_works_after_the_last_ask(self):
        game, results = play(RULES["hurried"], unsure(reason(3)), reason(3, repeated=True), offer(500))
        self.assertEqual([r.reaction for r in results], ["lower", "lower", "last_price"])
        self.assertEqual(results[1].price, play(RULES["hurried"], reason(3))[1][0].price)
        self.assertEqual(game.asks, 1)

    def test_no_repair_once_the_price_has_moved_or_is_final(self):
        for between, after in ((WALK, "hold"), (offer(600), "last_price")):
            game, results = play(RULES["hurried"], unsure(offer(500)), between, offer(500))
            self.assertEqual((results[2].reaction, results[2].price), (after, results[1].price))
            self.assertGreater(game.hesitant_asks[0].lost, 0)
        game, _ = play(RULES["cheerful"], unsure(offer(500)), reason(3), offer(500))
        self.assertEqual(game.price, play(RULES["cheerful"], unsure(offer(500)), reason(3))[0].price)

    def test_a_plain_request_repairs_any_ask_without_a_price(self):
        game, _ = play(RULES["hurried"], unsure(reason(3, "budget")), reason(1, "other"))
        self.assertEqual((game.price, game.asks), (play(RULES["hurried"], reason(3, "budget"))[0].price, 1))

    def test_talk_in_between_does_not_stop_a_repair(self):
        game, _ = play(RULES["cheerful"], unsure(offer(500)), Move("small_talk"), Move("unclear"), offer(500))
        self.assertEqual(game.price, 950)

    def test_another_reason_or_offer_is_not_the_same_ask(self):
        game, _ = play(RULES["cheerful"], unsure(reason(3, "budget")), reason(3, "quality"))
        self.assertEqual((game.asks, game.hesitant_asks[0].repaired), (2, False))
        game, _ = play(RULES["cheerful"], unsure(offer(500)), reason(1, "other"))
        self.assertEqual((game.asks, game.hesitant_asks[0].repaired), (2, False))
        game, _ = play(RULES["cheerful"], unsure(offer(500)), offer(550))
        self.assertEqual((game.asks, game.hesitant_asks[0].repaired), (2, False))

    def test_lost_is_what_a_firm_ask_would_have_saved_on_the_price_shown(self):
        game = Round(1200, 700, RULES["cheerful"], step=10)
        game.play(unsure(offer(500)))  # exactly 1075, and 950 if firm
        ask = game.hesitant_asks[0]
        self.assertEqual((ask.got, ask.if_firm, ask.lost), (1080, 950, 130))
        game = Round(1200, 700, RULES["hurried"], step=10)
        game.play(unsure(offer(1010)))  # a firm 1010 would have been taken
        self.assertEqual((game.hesitant_asks[0].if_firm, game.outcome), (1010, None))
        game = Round(300, 290, RULES["grumpy"], step=10)
        game.play(unsure(offer(200)))
        self.assertEqual(game.hesitant_asks[0].lost, 0)

    def test_hesitating_never_beats_the_best_firm_play(self):
        def best(rules, first, secret, step, unsure_too):
            """The lowest price any line of play can reach, over every order of up to five moves."""
            low = secret // 2 + 1
            asks = [offer(low), offer(low + step), offer(secret + step), reason(3, "budget"), reason(3, "quality")]
            asks += [unsure(ask) for ask in asks] if unsure_too else []
            found = Fraction(first)
            todo = [Round(first, secret, rules, step)]
            for _ in range(5):
                following = []
                for game in todo:
                    for move in (*asks, WALK):
                        if move is WALK and game.walked:
                            continue
                        if move.reason_type:
                            move = replace(move, repeated=move.reason_type in game.reasons)
                        after = copy.deepcopy(game)
                        after.play(move)
                        found = min(found, after.price)
                        if not after.outcome and not after.last_price and (after.price, after.waiting) != (game.price, game.waiting):
                            following.append(after)
                todo = list({repr(game): game for game in following}.values())
            return found

        for name, mood in (("auto_driver", "hurried"), ("auto_driver", "grumpy"), ("jacket_seller", "grumpy"), ("sabzi_seller", "hurried")):
            seller = characters.load(name)
            for secret in (seller["secret_prices"][0], seller["secret_prices"][-1]):
                how = RULES[mood], seller["first_price"], secret, seller["price_step"]
                firm, any_way = best(*how, False), best(*how, True)
                self.assertEqual(firm, any_way, (name, mood, secret))
                self.assertEqual(stars_for(how[1], secret, firm), 3)


class AutoFares(unittest.TestCase):
    def play(self, mood, *moves):
        game = Round(300, 180, RULES[mood], step=5)
        return game, [act(game, move).price for move in moves]

    def test_hurried_offer_then_walk_away(self):
        game, prices = self.play("hurried", offer(200), WALK, BUY)  # 252, then 201.6
        self.assertEqual((prices, game.stars), ([255, 205, 205], 3))

    def test_grumpy_reason_then_walk_away(self):
        game, prices = self.play("grumpy", reason(3), WALK, BUY)  # 252, then 201.6
        self.assertEqual((prices, game.stars), ([255, 205, 205], 3))

    def test_grumpy_offer_lowers_the_shown_fare(self):
        game, prices = self.play("grumpy", offer(200))
        self.assertEqual((game.price, prices, game.asks), (Fraction(2904, 10), [295], 1))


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
