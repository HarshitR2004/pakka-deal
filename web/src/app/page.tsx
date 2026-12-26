"use client";

import { Toran } from "@/components/art/Toran";
import { Bazaar } from "@/components/start/Bazaar";
import { LanguagePicker } from "@/components/start/LanguagePicker";
import { MicCheck } from "@/components/start/MicCheck";
import { Wordmark } from "@/components/ui/Wordmark";
import { useText } from "@/hooks/useText";

export default function StartPage() {
  const text = useText();
  return (
    <div className="flex min-h-dvh flex-col">
      <Toran />
      <header className="mx-auto w-full max-w-6xl px-6 pt-4 text-center">
        <Wordmark />
        <h1 className="mt-6 font-sign text-[2.6rem] leading-[1.05] indic:leading-tight sm:text-6xl lg:text-7xl">
          {text.title.map((line) => (
            <span key={line} className="block">
              {line}{" "}
            </span>
          ))}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-xl text-pretty">{text.intro}</p>
        <LanguagePicker />
      </header>
      <main>
        <Bazaar />
      </main>
      <footer className="flex-1 bg-mor px-6 py-8 text-malai">
        <div className="mx-auto grid max-w-6xl items-start gap-x-12 gap-y-5 md:grid-cols-2">
          <MicCheck />
          <p className="max-w-prose">{text.privacy}</p>
        </div>
      </footer>
    </div>
  );
}
