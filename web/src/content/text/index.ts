import type { LanguageCode } from "../languages";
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
export const TEXT: Record<LanguageCode, Text> = {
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
