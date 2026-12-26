import { LANGUAGES, type Language, type LanguageCode } from "@/content/languages";
import { savedText } from "@/lib/saved";
import { useSaved } from "./useSaved";

const savedLanguage = savedText("pakka-deal-language", LANGUAGES[0].code);

/** The language the player bargains in, the same for every seller. */
export function useLanguage(): [Language, (code: LanguageCode) => void] {
  const saved = useSaved(savedLanguage);
  return [LANGUAGES.find(({ code }) => code === saved) ?? LANGUAGES[0], savedLanguage.write];
}
