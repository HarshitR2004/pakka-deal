import asyncio
import unittest
from unittest.mock import AsyncMock, patch

import characters
from engine import Result
from replies import REACTIONS, format_price, instructions, passes, reply

JACKET = characters.load("jacket_seller")
SABZI = characters.load("sabzi_seller")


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
        for seller in (JACKET, SABZI):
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


class Reply(unittest.TestCase):
    def reply(self, actor):
        with patch("sarvam.act", actor):
            return asyncio.run(reply(JACKET, "hurried", Result("lower", 1000), "500 में दे दो", [], "test"))

    def test_good_line_gets_the_price(self):
        self.assertEqual(self.reply(AsyncMock(return_value="चलिए, {PRICE}।")), ("चलिए, 1,000।", True))

    def test_bad_line_is_replaced(self):
        self.assertEqual(self.reply(AsyncMock(return_value="चलिए, 1 रुपये।")), ("ठीक है, 1,000। पैक करूँ?", False))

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
