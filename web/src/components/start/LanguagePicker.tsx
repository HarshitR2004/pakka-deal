"use client";

import { htmlLang, LANGUAGES } from "@/content/languages";
import { useLanguage } from "@/hooks/useLanguage";
import { useText } from "@/hooks/useText";

export function LanguagePicker() {
  const [chosen, choose] = useLanguage();
  const text = useText();
  return (
    <fieldset className="mt-5 flex flex-wrap items-center justify-center gap-2">
      <legend className="float-left mr-2 pt-1 text-lg font-bold">{text.bargainIn}</legend>
      {LANGUAGES.map(({ code, name, ownName }) => (
        <label
          key={code}
          title={name}
          className="flex min-h-11 cursor-pointer items-center rounded-lg border-2 border-neel px-3 pt-1 text-lg font-semibold transition-colors hover:bg-malai has-checked:bg-neel has-checked:text-malai has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-sindoor"
        >
          <input
            type="radio"
            name="language"
            aria-label={name}
            checked={code === chosen.code}
            onChange={() => choose(code)}
            className="sr-only"
          />
          <span lang={htmlLang(code)}>{ownName}</span>
        </label>
      ))}
    </fieldset>
  );
}
