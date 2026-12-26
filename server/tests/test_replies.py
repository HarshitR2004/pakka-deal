import asyncio
import unittest
from unittest.mock import AsyncMock, patch

import characters
from engine import Result
from moves import words
from replies import ASKS_FOR_YES, GIVING_IN, HOLDING, REACTIONS, facts_used, format_price, instructions, passes, reply

JACKET = characters.load("jacket_seller")
SABZI = characters.load("sabzi_seller")
AUTO = characters.load("auto_driver")


class Checks(unittest.TestCase):
    def test_good_lines(self):
        self.assertTrue(passes("चलिए, {PRICE} दे दीजिए।", True, 24))
        self.assertTrue(passes("ठीक दाम बोलिए।", False, 24))

    def test_lines_that_break_a_guardrail(self):
        for line, needs_price in (
            ("", False), ("चलिए, दे दीजिए।", True), ("{PRICE}, नहीं तो {PRICE}", True), ("{PRICE} दीजिए", False),
            ("वहाँ 900 की है, यहाँ {PRICE}", True), ("९०० नहीं, {PRICE}", True), ("नौ सौ नहीं, {PRICE}", True),
            ("{PRICE}, पागल हो क्या?", True), ("**{PRICE}** दीजिए", True), ("{PRICE}\nदीजिए", True), ("[हँसकर] {PRICE}", True),
        ):
            self.assertFalse(passes(line, needs_price, 24), line)

    def test_word_limit(self):
        line = "ठीक है, {PRICE}। जल्दी बताइए, और customer खड़े हैं।"  # nine words
        self.assertTrue(passes(line, True, 9))
        self.assertFalse(passes(line, True, 8))

    def test_price_format(self):
        self.assertEqual([format_price(n) for n in (56, 790, 1200, 600000, 12345678)], ["56", "790", "1,200", "6,00,000", "1,23,45,678"])


class Character(unittest.TestCase):
    def test_every_prepared_line_and_example_passes(self):
        for seller in (JACKET, SABZI, AUTO):
            for mood, feel in seller["moods"].items():
                for reaction, (_, needs_price) in REACTIONS.items():
                    self.assertTrue(passes(feel["lines"][reaction], needs_price, feel["max_words"]), (mood, reaction))
                for line in feel["examples"]:
                    self.assertTrue(passes(line, True, feel["max_words"]), line)
                self.assertTrue(passes(feel["lines"]["greeting"], True, 24), mood)

    def test_moods_match_the_engine(self):
        from engine import RULES
        self.assertEqual(set(JACKET["moods"]), set(RULES))
        self.assertEqual(set(SABZI["moods"]), {"cheerful", "hurried"})
        self.assertEqual(set(AUTO["moods"]), {"hurried", "grumpy"})

    def test_actor_is_told_to_state_only_the_facts(self):
        for seller in (JACKET, SABZI, AUTO):
            text = instructions(seller, "hurried")
            self.assertIn("Claim nothing that is not in the background.", text)
            for fact in seller["facts"]:
                self.assertIn(fact["text"], text)

    def test_every_mood_has_a_word_limit(self):
        for seller in (JACKET, SABZI, AUTO):
            for mood, feel in seller["moods"].items():
                self.assertLessEqual(feel["max_words"], 18, (seller["id"], mood))

    def test_auto_driver_values(self):
        self.assertEqual((AUTO["item"], AUTO["first_price"], AUTO["price_step"]), ("Ride to the station", 300, 5))
        self.assertEqual(len({seller["speaker"] for seller in (SABZI, JACKET, AUTO)}), 3)

    def test_secret_prices_keep_the_same_proportions(self):
        for seller in (SABZI, JACKET, AUTO):
            for secret in seller["secret_prices"]:
                self.assertTrue(0.56 <= secret / seller["first_price"] <= 0.65, (seller["id"], secret))
        self.assertTrue(all(secret % 10 == 0 for secret in AUTO["secret_prices"]))


class Facts(unittest.TestCase):
    RECITED = "रेलवे स्टेशन जाना है। ऑटो तैयार है। ट्रैफिक है। Gas के दाम पता हैं... चलिए, {PRICE}।"

    def reply(self, seller, mood, reaction, line, said="थोड़ा कम करो"):
        with patch("sarvam.act", AsyncMock(return_value=line)) as actor:
            text, acted = asyncio.run(reply(seller, mood, Result(reaction, 225), said, [], "test"))
        return text, acted, actor.await_count

    def test_closing_lines_never_call_the_actor(self):
        for seller in (JACKET, SABZI, AUTO):
            for mood, feel in seller["moods"].items():
                for reaction in ("accept", "let_go", "send_off"):
                    said = self.reply(seller, mood, reaction, self.RECITED)
                    self.assertEqual(said, (feel["lines"][reaction].replace("{PRICE}", "225"), False, 0))

    def test_far_too_low_offers_get_the_prepared_line_that_asks_for_a_better_one(self):
        for seller in (JACKET, SABZI, AUTO):
            for mood, feel in seller["moods"].items():
                line = feel["lines"]["warn"]
                self.assertEqual(self.reply(seller, mood, "warn", "आप इतने में नहीं मानेंगे।"), (line, False, 0))
                self.assertRegex(line, "(ठीक|सही) (दाम|किराया) बोलिए।$")

    def test_reciting_the_facts_is_replaced(self):
        self.assertEqual(facts_used(self.RECITED, AUTO, "ठीक है, चलो"), 4)
        for seller, mood, line in (
            (AUTO, "grumpy", self.RECITED),
            (AUTO, "grumpy", "Traffic है, gas महंगी है। {PRICE}।"),
            (JACKET, "cheerful", "किराया भरना है, ग्राहक खड़े हैं। {PRICE} दीजिए।"),
        ):
            self.assertFalse(self.reply(seller, mood, "lower", line)[1], line)

    def test_holding_the_price_never_sounds_like_giving_in(self):
        line = "चलिए, {PRICE} दे दीजिए।"
        for reaction in HOLDING:
            self.assertFalse(self.reply(JACKET, "cheerful", reaction, line)[1], reaction)
            for seller in (JACKET, SABZI, AUTO):
                for feel in seller["moods"].values():
                    self.assertFalse(words(feel["lines"][reaction]) & GIVING_IN, feel["lines"][reaction])
        self.assertTrue(self.reply(JACKET, "cheerful", "lower", line)[1])

    def test_the_actor_is_told_to_be_kind_about_a_hesitant_ask(self):
        self.assertIn("Never mock them", instructions(AUTO, "grumpy"))
        for hesitant in (True, False):
            with patch("sarvam.act", AsyncMock(return_value="")) as actor:
                asyncio.run(reply(AUTO, "grumpy", Result("lower", 225), "थोड़ा कम हो सकता है क्या?", [], "test", hesitant))
            self.assertEqual("Be kind about it" in actor.await_args.args[1], hesitant)

    def test_the_seller_is_the_one_who_gives_in(self):
        self.assertIn("never tell the customer to agree", REACTIONS["lower"][0])
        for seller in (JACKET, SABZI, AUTO):
            for feel in seller["moods"].values():
                for line in (*feel["examples"], feel["lines"]["lower"]):
                    self.assertNotRegex(line, "मान (जाओ|जाइए|लो|लीजिए)")
        for line in ("ठीक है, आप लोग मान जाओ। {PRICE} दे दीजिए।", "ठीक है आप, मान गया। {PRICE} लगेंगे।", "ठीक है आप... {PRICE} दे दीजिए।"):
            self.assertFalse(passes(line, True, 18), line)
        for line in ("अच्छा ठीक है, {PRICE} दे दीजिए।", "ठीक है, आप इतने पक्के customer हैं! {PRICE}।", "मैं मान गया, {PRICE}।"):
            self.assertTrue(passes(line, True, 18), line)

    def test_no_line_asks_for_a_spoken_yes(self):
        for seller in (JACKET, SABZI, AUTO):
            for mood, feel in seller["moods"].items():
                for line in (*feel["examples"], *feel["lines"].values(), *seller["fallback"].values()):
                    self.assertNotRegex(line, ASKS_FOR_YES, mood)
                for reaction in ("your_call", "agree"):
                    self.assertEqual(feel["lines"][reaction].count("{PRICE}"), 1)
        self.assertFalse(passes("ठीक है, {PRICE}। पैक करूँ?", True, 18))
        self.assertTrue(passes("आप कितने में लेंगे? {PRICE} है।", True, 18))

    def test_one_fact_is_fine_and_answering_the_customer_is_not_counted(self):
        self.assertTrue(self.reply(AUTO, "grumpy", "lower", "Traffic देखा है... {PRICE} लगेंगे।")[1])
        line = "Station पास है तो क्या, traffic तो है। {PRICE}।"
        self.assertTrue(self.reply(AUTO, "grumpy", "lower", line, "Station पास ही है")[1])
        self.assertFalse(self.reply(AUTO, "grumpy", "lower", line, "थोड़ा कम करो")[1])


class Reply(unittest.TestCase):
    def reply(self, actor):
        with patch("sarvam.act", actor):
            return asyncio.run(reply(JACKET, "hurried", Result("lower", 1000), "500 में दे दो", [], "test"))

    def test_good_line_gets_the_price(self):
        self.assertEqual(self.reply(AsyncMock(return_value="चलिए, {PRICE}।")), ("चलिए, 1,000।", True))

    def test_bad_line_is_replaced(self):
        self.assertEqual(self.reply(AsyncMock(return_value="चलिए, 1 रुपये।")), ("ठीक है, 1,000। जल्दी देख लीजिए।", False))

    def test_long_hurried_line_is_replaced(self):
        long = "नहीं sir, फ़ैशन जैकेट का किराया भी भरना है। {PRICE}, जल्दी बताइए।"
        self.assertFalse(self.reply(AsyncMock(return_value=long))[1])

    def test_failed_actor_is_replaced(self):
        with self.assertLogs():
            self.assertEqual(self.reply(AsyncMock(side_effect=TimeoutError))[1], False)

    def test_player_words_never_reach_the_instructions(self):
        self.assertNotIn("500 में दे दो", instructions(JACKET, "hurried"))


if __name__ == "__main__":
    unittest.main()
