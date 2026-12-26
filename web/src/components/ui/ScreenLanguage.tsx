"use client";

import type { ReactNode } from "react";
import { htmlLang } from "@/content/languages";
import { useLanguage } from "@/hooks/useLanguage";

/** Tells browsers and screen readers which language the screens are in. Hindi rounds have English ones. */
export function ScreenLanguage({ children }: { children: ReactNode }) {
  const [{ code }] = useLanguage();
  return <div lang={code === "hi-IN" ? "en-IN" : htmlLang(code)}>{children}</div>;
}
