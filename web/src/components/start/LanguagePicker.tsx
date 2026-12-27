"use client";

import { htmlLang, LANGUAGES } from "@/content/languages";
import { useLanguage } from "@/hooks/useLanguage";
import { useText } from "@/hooks/useText";

export function LanguagePicker() {
  const [chosen, choose] = useLanguage();
  const text = useText();
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{text.bargainIn}</legend>
      <div className="flex flex-wrap gap-1 xl:gap-1.5">
        {LANGUAGES.map(({ code, name, ownName }) => (
          <label
            key={code}
            title={name}
            className="flex min-h-8 cursor-pointer items-center rounded-lg border-2 border-malai/60 px-2 pt-0.5 text-base xl:px-2.5 font-semibold transition-colors hover:border-haldi has-checked:border-haldi has-checked:bg-haldi has-checked:text-neel has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-sindoor"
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
      </div>
    </fieldset>
  );
}
