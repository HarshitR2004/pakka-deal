"use client";

import { Backdrop } from "@/components/art/Backdrop";
import { Toran } from "@/components/art/Toran";
import { CharacterPicker } from "@/components/start/CharacterPicker";
import { LanguagePicker } from "@/components/start/LanguagePicker";
import { ButtonLink } from "@/components/ui/Button";
import { Wordmark } from "@/components/ui/Wordmark";
import { LEVELS, levelPath } from "@/content/levels";
import { usePlayer } from "@/hooks/usePlayer";
import { useProgress } from "@/hooks/useProgress";
import { useText } from "@/hooks/useText";

/** The first screen: pick a character and a language, then go to the first seller still to play. */
export default function HomePage() {
  const text = useText();
  const [player] = usePlayer();
  const progress = useProgress();
  const level = LEVELS.find(({ id }) => progress[id] === undefined) ?? LEVELS[0];
  const { name, line } = text.players[player];
  return (
    <main className="flex min-h-dvh flex-col">
      <section className="relative flex flex-1 flex-col overflow-hidden">
        <svg
          viewBox="-270 -60 1300 480"
          preserveAspectRatio="xMidYMax slice"
          aria-hidden
          className="absolute inset-0 h-full w-full overflow-visible"
        >
          <Backdrop />
        </svg>
        <Toran className="relative" />
        <header className="relative px-6 text-center">
          <Wordmark />
          <h1 className="font-sign text-3xl leading-tight text-balance xl:text-5xl">{text.title.join(" ")}</h1>
          <p className="mt-1 inline-block rounded-full bg-malai px-5 pt-1.5 pb-0.5 text-xl font-semibold">{text.pick}</p>
        </header>
        <div className="relative mt-auto pt-3 pb-2">
          <CharacterPicker />
        </div>
      </section>
      <div aria-hidden className="kerb relative h-3 shrink-0" />
      <section className="bg-neel px-6 pt-2.5 pb-3 text-malai">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 lg:flex-nowrap xl:gap-x-8">
          <div className="min-w-0 flex-1 basis-lg lg:basis-0">
            <LanguagePicker />
            <p className="mt-2 max-w-3xl text-sm leading-snug opacity-80">{text.privacy}</p>
          </div>
          <div className="flex basis-64 flex-col lg:shrink-0 lg:basis-52 xl:basis-60 items-center gap-1.5 text-center">
            <p aria-live="polite" className="leading-snug">
              <span className="font-sign text-xl text-haldi">{name}</span>
              <br />
              {line}
            </p>
            <ButtonLink href={levelPath(level)} className="w-full text-2xl">
              {text.start}
            </ButtonLink>
          </div>
        </div>
      </section>
    </main>
  );
}
