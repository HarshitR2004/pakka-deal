import type { LanguageCode } from "../languages";
import type { SellerId } from "../levels";
import { bn } from "./bn";
import { en, type Text } from "./en";
import { gu } from "./gu";
import { hi } from "./hi";
import { kn } from "./kn";
import { ml } from "./ml";
import { mr } from "./mr";
import { od } from "./od";
import { pa } from "./pa";
import { ta } from "./ta";
import { te } from "./te";

export type { Text } from "./en";

/** What the screens say in each language. */
const TEXT: Record<LanguageCode, Text> = {
  "hi-IN": hi,
  "en-IN": en,
  "bn-IN": bn,
  "gu-IN": gu,
  "kn-IN": kn,
  "ml-IN": ml,
  "mr-IN": mr,
  "od-IN": od,
  "pa-IN": pa,
  "ta-IN": ta,
  "te-IN": te,
};

type Words = { [name: string]: unknown };

const isGroup = (value: unknown): value is Words =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const replaceIn = (words: Words, own: Words): Words => ({
  ...words,
  ...Object.fromEntries(
    Object.entries(own).map(([name, value]) => [name, isGroup(value) ? replaceIn(words[name] as Words, value) : value]),
  ),
});

/** The words in a language, or at the stall of a seller who needs some of their own. */
export function textFor(code: LanguageCode, seller?: SellerId) {
  const text = TEXT[code];
  const own = seller && (text.own as Partial<Record<SellerId, Words>>)[seller];
  return own ? (replaceIn(text, own) as Text) : text;
}
