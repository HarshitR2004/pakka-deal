import asyncio
import re
import unittest
from unittest.mock import AsyncMock, patch

import characters
import clips
import moves
import sarvam
from engine import Move, Result
from moves import normalise, read, read_simple_elsewhere, split_numbers
from replies import (
    ASKS_FOR_YES, GIVING_IN, HOLDING, INSTEAD, REACTIONS, TOO_ALIKE, alike, facts_used, fits_language, instructions, last_line, mentions, passes,
    prepared, reply,
)
from round_manager import RoundManager, new_words

SELLERS = ("sabzi_seller", "jacket_seller", "auto_driver", "phone", "landlord", "hr")
OTHERS = [code for code in characters.LANGUAGES if code != "hi-IN"]
WANTED = {"greeting", *REACTIONS}
FORM = {"move": "reason", "amount": None, "strength": 1, "reason_type": "other", "repeated": False, "rude": False, "hesitant": False}


def everyone(codes=characters.LANGUAGES):
    for code in codes:
        for name in SELLERS:
            yield code, characters.load(name, code)


def quick(seller):
    """The mood with the shortest lines. The phone seller is never hurried."""
    return seller["moods"].get("hurried") or seller["moods"]["grumpy"]


class Files(unittest.TestCase):
    def test_every_language_has_every_line(self):
        hindi = {name: characters.load(name) for name in SELLERS}
        for code, seller in everyone():
            same = hindi[seller["id"]]
            self.assertEqual(set(seller), set(same), code)
            self.assertEqual(set(seller["moods"]), set(same["moods"]), code)
            self.assertEqual(seller.get("first_round", {}).keys(), same.get("first_round", {}).keys(), code)
            for mood, feel in seller["moods"].items():
                where = (code, seller["id"], mood)
                self.assertEqual(set(feel["lines"]), WANTED, where)
                self.assertGreaterEqual(len(feel["examples"]), 3, where)
                for name, line in feel["lines"].items():
                    needs_price = name == "greeting" or REACTIONS[name][1]
                    self.assertEqual(line.count("{PRICE}"), needs_price, (where, name))
                    self.assertNotRegex(line.replace("{PRICE}", ""), r"[{}]", (where, name))
                    self.assertTrue(line.strip(), (where, name))
                for line in feel["examples"]:
                    self.assertEqual(line.count("{PRICE}"), 1, where)

    def test_every_language_has_every_setting(self):
        needed = {
            "name", "letters", "write", "speech", "not_when_holding", "nudge", "leave", "leaving", "polite", "price_words",
            "no", "noises", "giving_in", "asks_for_yes", "blocked", "number_words", "number_starts", "judge_examples", "code",
        }
        for code in OTHERS:
            language = characters.load("auto_driver", code)["language"]
            self.assertEqual(needed - set(language), set(), code)
            kinds = [(example["move"], example.get("hesitant", False)) for example in language["judge_examples"]]
            for kind in (("offer", False), ("offer", True), ("reason", False), ("reason", True), ("walk_away", False), ("accept", False)):
                self.assertIn(kind, kinds, code)

    def test_own_script_only(self):
        for code, seller in everyone(OTHERS):
            language = seller["language"]
            for feel in seller["moods"].values():
                for line in (*feel["examples"], *feel["lines"].values()):
                    self.assertTrue(fits_language(line, {**language, "asks_for_yes": []}), (code, line))
            for line in self.said_by_player(seller):
                own = characters.letters(language)
                self.assertTrue(own.search(line), (code, line))
                self.assertFalse([char for char in line if char.isalpha() and not char.isascii() and not own.match(char)], (code, line))

    def test_hindi_lines_for_the_player_are_in_devanagari(self):
        for name in SELLERS:
            for line in self.said_by_player(characters.load(name)):
                self.assertRegex(line, "[ऀ-ॿ]", name)
                self.assertLessEqual(set(re.findall(r"[a-z']+", line.replace("{PRICE}", "").lower())), {"sir", "ma'am", "offer"}, (name, line))

    def said_by_player(self, seller):
        shown = seller.get("first_round", {})
        return [
            seller["hint"], seller["firm_ask"], seller["firm_request"], seller["language"]["leave"],
            *(shown[name] for name in ("offer_hint", "walk_away_hint") if name in shown),
        ]

    def test_prices_and_rules_are_the_same_everywhere(self):
        for code, seller in everyone(OTHERS):
            hindi = characters.load(seller["id"])
            for name in ("first_price", "price_step", "secret_prices"):
                self.assertEqual(seller[name], hindi[name], code)
            for mood, feel in seller["moods"].items():
                for name in ("pace", "loudness", "temperature", "style"):
                    self.assertEqual(feel[name], hindi["moods"][mood][name], code)

    def test_voices_belong_to_the_language(self):
        for code, seller in everyone():
            self.assertRegex(seller["speaker"], f"_{'or' if code == 'od-IN' else code[:2]}_", code)

    def test_unknown_languages_mean_hindi(self):
        for code in (None, "", "fr-FR", "ta", 5, [], {"a": 1}):
            self.assertEqual(characters.pick(code), "hi-IN")
        self.assertEqual([characters.pick(code) for code in characters.LANGUAGES], list(characters.LANGUAGES))


class Lines(unittest.TestCase):
    def test_every_prepared_line_passes_the_checks_on_the_actor(self):
        for code, seller in everyone():
            language = seller["language"]
            for mood, feel in seller["moods"].items():
                where = (code, seller["id"], mood)
                for reaction, (_, needs_price) in REACTIONS.items():
                    line = feel["lines"][reaction]
                    self.assertTrue(passes(line, needs_price, feel["max_words"]), (where, reaction, line))
                    self.assertTrue(fits_language(line, language), (where, reaction, line))
                for line in feel["examples"]:
                    self.assertTrue(passes(line, True, feel["max_words"]) and fits_language(line, language), (where, line))
                    self.assertLessEqual(facts_used(line, seller, ""), 1, (where, line))
                self.assertTrue(passes(feel["lines"]["greeting"], True, 24), where)

    def test_holding_never_sounds_like_giving_in(self):
        for code, seller in everyone(OTHERS):
            for feel in seller["moods"].values():
                for reaction in HOLDING:
                    line = feel["lines"][reaction]
                    self.assertFalse(moves.words(line) & GIVING_IN or mentions(line, seller["language"]["giving_in"]), (code, line))

    def test_no_line_asks_for_a_spoken_yes(self):
        for code, seller in everyone(OTHERS):
            for line in seller["language"]["asks_for_yes"]:
                self.assertFalse(fits_language(f"{quick(seller)['lines']['lower']} {line}?", seller["language"]), (code, line))
            for line in seller["fallback"].values():
                self.assertNotRegex(line, ASKS_FOR_YES)

    def test_the_call_back_starts_with_words_that_can_play_first(self):
        for code, seller in everyone():
            for mood in seller["moods"]:
                self.assertGreater(len(clips.call_back_opening(seller, mood).split()), 1, code)


class Actor(unittest.TestCase):
    def say(self, seller, reaction, line, said="..."):
        mood = "hurried" if "hurried" in seller["moods"] else "grumpy"
        with patch("sarvam.act", AsyncMock(return_value=line)) as actor:
            return asyncio.run(reply(seller, mood, Result(reaction, 225), said, [], "test")), actor.await_count

    def test_the_actor_is_told_the_language(self):
        for code, seller in everyone(OTHERS):
            for mood in seller["moods"]:
                text = instructions(seller, mood)
                self.assertIn(seller["language"]["write"], text)
                self.assertNotIn("Hindi", text.replace("never Hindi", ""), code)
                self.assertNotRegex(text, "[\u0900-\u0963\u0966-\u097f]" if code != "mr-IN" else "इतने में", code)

    def test_lines_that_break_a_guardrail_are_replaced(self):
        for code, seller in everyone(OTHERS):
            language, lines = seller["language"], quick(seller)["lines"]
            good = lines["lower"]
            self.assertEqual(self.say(seller, "lower", good), ((good.replace("{PRICE}", "225"), True), 1), code)
            other = "ਠੀਕ ਹੈ" if code != "pa-IN" else "சரி"
            for bad in (
                good.replace("{PRICE}", "225"), f"{good} 5", f"{good} {other}", "Come, {PRICE}. Get in quickly brother." if code != "en-IN" else "चलिए, {PRICE}।",
                f"{good} {language['number_starts'].split()[0]}", f"{good} {language['blocked'].split()[0]}",
                f"{good} {language['asks_for_yes'][0]}?",
            ):
                self.assertFalse(self.say(seller, "lower", bad)[0][1], (code, bad))

    def test_holding_uses_the_prepared_line_where_we_cannot_check_well(self):
        for code, seller in everyone(OTHERS):
            for reaction in ("ask_again", *(HOLDING if not seller["language"].get("actor_can_hold", True) else ())):
                (line, acted), calls = self.say(seller, reaction, "x")
                self.assertEqual((acted, calls), (False, 0), code)
            lowering = quick(seller)["lines"]["lower"]
            for reaction in ("chat", "go_back"):
                if mentions(lowering, seller["language"]["giving_in"]):
                    self.assertFalse(self.say(seller, reaction, lowering)[0][1], code)


class NotTwice(unittest.TestCase):
    def test_no_seller_says_the_same_line_twice_running(self):
        for code, seller in everyone():
            for mood in seller["moods"]:
                recent = []
                for price in (1100, 1050, 1000, 950):
                    with patch("sarvam.act", AsyncMock(side_effect=TimeoutError)), self.assertLogs():
                        line, _ = asyncio.run(reply(seller, mood, Result("lower", price), "...", recent, "test"))
                    self.assertLess(alike(line, last_line(recent, "")), TOO_ALIKE, (code, seller["id"], mood, line))
                    recent += ['Customer: "..."', f'You: "{line}"']

    def test_prepared_lines_change_when_repeated(self):
        for code, seller in everyone():
            for mood, feel in seller["moods"].items():
                for reaction in ("lower", "ask_again", *INSTEAD):
                    line = feel["lines"][reaction]
                    self.assertLess(alike(prepared(seller, mood, reaction, line), line), TOO_ALIKE, (code, seller["id"], mood, reaction))

    def test_a_near_copy_from_the_actor_is_replaced(self):
        seller = characters.load("auto_driver", "ta-IN")
        lower = seller["moods"]["grumpy"]["lines"]["lower"]
        with patch("sarvam.act", AsyncMock(return_value=lower)) as actor:
            line, acted = asyncio.run(reply(seller, "grumpy", Result("lower", 240), "...", [f'You: "{lower.replace("{PRICE}", "270")}"'], "test"))
        self.assertFalse(acted)
        self.assertNotEqual(line, lower.replace("{PRICE}", "240"))
        self.assertIn(lower.replace("{PRICE}", "270"), actor.await_args.args[1])


class Understanding(unittest.TestCase):
    def setUp(self):
        moves._judged.clear()

    def rule(self, seller, text):
        return read_simple_elsewhere(split_numbers(text), seller["language"])

    def test_suggested_lines(self):
        for code, seller in everyone(OTHERS):
            for amount, written in () if seller.get("up") else ((40, "40"), (1010, "1,010")):  # the judge reads a salary
                self.assertEqual(self.rule(seller, seller["firm_ask"].replace("{PRICE}", written)), Move("offer", amount=amount), code)
            self.assertEqual(self.rule(seller, seller["language"]["leave"]), Move("walk_away"), code)

    def test_a_plain_no_in_english_or_the_language(self):
        for code, seller in everyone(OTHERS):
            for no in ("No.", "no", *seller["language"]["no"].split()):
                self.assertIn(self.rule(seller, no), (Move("refuse"), Move("walk_away")), (code, no))

    def test_digits_of_every_script(self):
        for start, code in ((0x9E6, "bn"), (0xA66, "pa"), (0xAE6, "gu"), (0xB66, "od"), (0xBE6, "ta"), (0xC66, "te"), (0xCE6, "kn"), (0xD66, "ml"), (0x966, "mr")):
            self.assertEqual(normalise("".join(chr(start + digit) for digit in (2, 0, 5))), "205", code)

    def test_english_prices_in_words(self):
        for said, digits in (
            ("fifty", "50"), ("Seven hundred.", "700."), ("two hundred and twenty rupees", "220 rupees"), ("two twenty", "220"),
            ("one thousand and fifty", "1050"), ("eight fifty", "850"), ("twenty-five", "25"), ("a hundred", "100"), ("ten fifty", "1050"),
            ("twelve hundred", "1200"), ("go for220", "go for 220"), ("this one is torn", "this one is torn"), ("often", "often"), ("nine and a half", "9 and a half"),
        ):
            self.assertEqual(split_numbers(said), digits)
        self.assertEqual(self.rule(characters.load("jacket_seller", "en-IN"), "Bhaiya, give it for seven hundred"), Move("offer", amount=700))

    def test_kannada_prices_in_words(self):
        language = characters.load("auto_driver", "kn-IN")["language"]
        for said, digits in (
            ("ಇನ್ನೂರು ರೂಪಾಯಿಗೆ ಬನ್ನಿ", "200 ರೂಪಾಯಿಗೆ ಬನ್ನಿ"), ("ಇನ್ನೂರ ಇಪ್ಪತ್ತು ರೂಪಾಯಿ", "220 ರೂಪಾಯಿ"), ("ಐವತ್ತಕ್ಕೆ ಕೊಡಿ", "50 ಕೊಡಿ"),
            ("ಎಂಟುನೂರಕ್ಕೆ", "800"), ("ಇನ್ನೂ ಸ್ವಲ್ಪ", "ಇನ್ನೂ ಸ್ವಲ್ಪ"),
        ):
            self.assertEqual(split_numbers(said, language), digits)

    def test_tamil_prices_in_words(self):
        language = characters.load("auto_driver", "ta-IN")["language"]
        for said, digits in (
            ("இருநூற்று முப்பது ரூபாய்", "230 ரூபாய்"), ("எண்ணூறுக்கு", "800"), ("ஆயிரத்து நூத்தி எழுபது", "1170"), ("நூல் கூட வராது", "நூல் கூட வராது"),
        ):
            self.assertEqual(split_numbers(said, language), digits)

    def test_the_kannada_voice_gets_words_where_it_misreads_digits(self):
        for text, spoken in (
            ("230 ರೂಪಾಯಿ", "ಇನ್ನೂರ ಮೂವತ್ತು ರೂಪಾಯಿ"), ("1,170 ರೂಪಾಯಿ", "ಸಾವಿರದ ನೂರ ಎಪ್ಪತ್ತು ರೂಪಾಯಿ"), ("295 200 1,080 72", "295 200 1,080 72"),
        ):
            self.assertEqual(sarvam.aloud(text, "kn-IN"), spoken)
        self.assertEqual(sarvam.aloud("230 रुपये", "mr-IN"), "230 रुपये")

    def test_an_ending_joined_to_a_price(self):
        self.assertEqual(normalise(split_numbers("1,200க்கு")).split(), ["1200", normalise("க்கு")])
        self.assertEqual(split_numbers("₹700-க்கு கொடுங்க"), "700 க்கு கொடுங்க")
        self.assertEqual(normalise(split_numbers("২০০টাকা")).split()[0], "200")

    def test_the_judge_reads_the_rest_and_is_told_the_language(self):
        for code, seller in everyone(OTHERS):
            line = seller["firm_request"]
            judge = AsyncMock(return_value=FORM)
            with patch("sarvam.judge", judge):
                move = asyncio.run(read(line, seller, []))
            self.assertEqual((move, judge.await_count), (Move("reason", strength=1, reason_type="other"), 1), code)
            prompt = judge.await_args.args[0]
            self.assertIn(f"The line is in {seller['language']['name']}, Hindi, English or a mix.", prompt)
            for example in seller["language"]["judge_examples"]:
                self.assertIn(example["say"], prompt)
            self.assertNotRegex(prompt, "<[a-z_]+>")

    def test_the_same_words_in_two_languages_are_judged_apart(self):
        judge = AsyncMock(return_value=FORM)
        with patch("sarvam.judge", judge):
            for code in OTHERS:
                asyncio.run(read("Too much, brother", characters.load("jacket_seller", code), []))
        self.assertEqual(judge.await_count, len(OTHERS))

    def test_the_sellers_own_voice_is_ignored(self):
        for code, seller in everyone(OTHERS):
            line = quick(seller)["lines"]["lower"].replace("{PRICE}", "210")
            self.assertEqual(new_words(line, line, seller["language"]), 0, code)
            self.assertGreaterEqual(new_words(seller["firm_request"], line, seller["language"]), 1, code)


class Rounds(unittest.IsolatedAsyncioTestCase):
    async def test_a_round_starts_in_its_language(self):
        for code in characters.LANGUAGES:
            sent, used = [], {}

            async def send(message):
                sent.append(message)
                if message["type"] == "line_ended":
                    manager.playback_done(message["line_id"])

            async def nothing(_):
                pass

            async def clip(text, character, mood):
                return b"\0\0"

            def listen(keyterms, language):
                used["ears"] = language
                raise ConnectionError

            manager = RoundManager(send, nothing, 1, True, language=code)
            with patch("clips.get", clip), patch("sarvam.listen", listen), self.assertLogs():
                await asyncio.wait_for(manager.run(), 3)
            language = characters.load("sabzi_seller", code)["language"]
            self.assertEqual((sent[0]["type"], sent[0]["leave"], used["ears"]), ("round_started", language["leave"], code))


if __name__ == "__main__":
    unittest.main()
