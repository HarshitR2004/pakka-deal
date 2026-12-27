import { createContext, useContext } from "react";
import type { SellerId } from "@/content/levels";
import { textFor } from "@/content/text";
import { useLanguage } from "./useLanguage";

/** Set around the screens of one seller, who may need words of their own. */
export const AtStall = createContext<SellerId | undefined>(undefined);

/** What the screens say in the player's language. */
export const useText = () => textFor(useLanguage()[0].code, useContext(AtStall));
