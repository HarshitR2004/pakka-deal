import { TEXT } from "@/content/text";
import { useLanguage } from "./useLanguage";

/** What the screens say in the player's language. */
export const useText = () => TEXT[useLanguage()[0].code];
